import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import Pager from '@components/Pager'
import PointerFace from '@components/PointerFace'
import { PenIcon, StarIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { brandMood } from '@lib/mood'
import { brandBySlug, brandReplyTime, listComplaints } from '@lib/queries'
import { counted, duration, formatNumber } from '@lib/site'

type Props = { params: Promise<{ slug: string }>, searchParams: Promise<{ page?: string | string[] }> }

async function load(params: Props['params']) {
    const { slug } = await params
    let decoded = slug
    try { decoded = decodeURIComponent(slug) } catch { }
    const brand = brandBySlug(decoded)
    if (!brand || brand.total === 0) notFound()
    return brand
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const brand = await load(params)
    return { title: (await getTranslations('Brands'))('pageTitle', { brand: brand.name }) }
}

export default async function Page({ params, searchParams }: Props) {
    const brand = await load(params)
    const t = await getTranslations('Brands')
    const tCategory = await getTranslations('Categories')
    const tComplaint = await getTranslations('Complaint')
    const locale = await getLocale()
    const { items, page, pages } = listComplaints({ brand: brand.slug, page: parseInt(String((await searchParams).page)) })

    const replyTime = brandReplyTime(brand.id)
    const reply = replyTime === null ? null : duration(replyTime)
    const stats: [string, React.ReactNode][] = [
        [t('statTotal'), formatNumber(brand.total, locale)],
        [t('statResolved'), `${Math.round((brand.resolved / brand.total) * 100)}%`],
        [t('statReply'), !reply ? t('none') : reply.unit === 'underHour' ? tComplaint('underHour') : t(reply.unit, counted(reply.count, locale))],
        [t('statRating'), brand.rating === null ? t('none') : <span className='inline-flex items-center gap-2'>{brand.rating.toFixed(1)} <StarIcon className='w-7 h-7 text-star' /></span>],
    ]
    return (
        <PageShell>
            <div className='flex flex-wrap items-center gap-5 sm:gap-7'>
                <PointerFace level={brandMood(brand.total, brand.resolved)} className='w-20 sm:w-28' />
                <div className='min-w-0'>
                    <PageTitle>{brand.name}</PageTitle>
                    <p className='mt-1 text-lg text-muted'>{tCategory(brand.category)}</p>
                </div>
                <Link href={`/sikayet-yaz?marka=${encodeURIComponent(brand.name)}`} className='pinkbutton min-h-12 px-7 sm:ml-auto'><PenIcon /> {t('write')}</Link>
            </div>
            <dl className='grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mt-10'>
                {stats.map(([name, value]) => (
                    <div key={name} className='bg-violent rounded-3xl p-5 sm:p-6'>
                        <dt className='text-muted'>{name}</dt>
                        <dd className='text-2xl sm:text-3xl font-semibold mt-2'>{value}</dd>
                    </div>
                ))}
            </dl>
            <div className='complaintgrid mt-12'>
                {items.map((c) => <Minicomplaint key={c.id} complaint={c} />)}
            </div>
            <Pager page={page} pages={pages} href={(n) => `/markalar/${brand.slug}?page=${n}`} />
        </PageShell>
    )
}
