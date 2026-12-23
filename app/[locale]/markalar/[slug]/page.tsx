import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { toggleFollow } from '@app/actions'
import BrandName from '@components/BrandName'
import { SubmitButton } from '@components/Forms'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import Pager from '@components/Pager'
import PointerFace from '@components/PointerFace'
import StatGrid from '@components/StatGrid'
import { ArrowIcon, BellIcon, PenIcon, StarIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { currentUser } from '@lib/auth'
import { brandMood } from '@lib/mood'
import { brandBySlug, brandReplyTime, followsBrand, listComplaints } from '@lib/queries'
import { counted, duration, formatNumber } from '@lib/site'

type Props = { params: Promise<{ slug: string }>, searchParams: Promise<{ page?: string | string[] }> }

// Başlıq və səhifə eyni markanı soruşur, baza bir dəfə oxunur.
const findBrand = cache(brandBySlug)

async function load(params: Props['params']) {
    const { slug } = await params
    let decoded = slug
    try { decoded = decodeURIComponent(slug) } catch { }
    const brand = await findBrand(decoded)
    if (!brand || (brand.total === 0 && !brand.verified)) notFound()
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
    const tMark = await getTranslations('Brand')
    const locale = await getLocale()
    const user = await currentUser()
    const pageNumber = parseInt(String((await searchParams).page))
    const [follows, { items, page, pages }, replyTime] = await Promise.all([
        !!user && followsBrand(user.id, brand.id),
        listComplaints({ brand: brand.slug, page: pageNumber }),
        brandReplyTime(brand.id),
    ])
    const reply = replyTime === null ? null : duration(replyTime)
    const stats: [string, React.ReactNode][] = [
        [t('statTotal'), formatNumber(brand.total, locale)],
        [t('statResolved'), `${Math.round((brand.resolved / Math.max(1, brand.total)) * 100)}%`],
        [t('statReply'), !reply ? t('none') : reply.unit === 'underHour' ? tComplaint('underHour') : t(reply.unit, counted(reply.count, locale))],
        [t('statRating'), brand.rating === null ? t('none') : <span className='inline-flex items-center gap-2'>{brand.rating.toFixed(1)} <StarIcon className='w-7 h-7 text-star' /></span>],
    ]
    return (
        <PageShell>
            <div className='flex flex-wrap items-center gap-5 sm:gap-7'>
                <PointerFace level={brandMood(brand.total, brand.resolved)} className='w-20 sm:w-28' />
                <div className='min-w-0'>
                    <PageTitle><BrandName name={brand.name} verified={brand.verified} /></PageTitle>
                    <p className='flex flex-wrap items-center gap-x-5 mt-1 text-lg text-muted'>
                        {tCategory(brand.category)}
                        {brand.website && <a href={brand.website} target='_blank' rel='noopener noreferrer nofollow ugc' className='inline-flex items-center gap-1.5 text-base underline underline-offset-4 py-1'>{tMark('website')} <ArrowIcon className='w-4 h-4 -rotate-45' /></a>}
                    </p>
                </div>
                <div className='flex flex-wrap gap-3 sm:ml-auto'>
                    <form action={toggleFollow}>
                        <input type='hidden' name='brand' value={brand.id} />
                        <SubmitButton className='graybutton min-h-12'><BellIcon className={`w-5 h-5 ${follows ? 'fill-current text-iris' : ''}`} /> {follows ? tMark('following') : tMark('follow')}</SubmitButton>
                    </form>
                    <Link href={`/sikayet-yaz?marka=${encodeURIComponent(brand.name)}`} className='pinkbutton min-h-12 px-7'><PenIcon /> {t('write')}</Link>
                </div>
            </div>
            <div className='mt-10'><StatGrid items={stats.map(([name, value]) => ({ name, value }))} /></div>
            <div className='complaintgrid mt-12'>
                {items.map((c) => <Minicomplaint key={c.id} complaint={c} />)}
            </div>
            <Pager page={page} pages={pages} href={(n) => `/markalar/${brand.slug}?page=${n}`} />
        </PageShell>
    )
}
