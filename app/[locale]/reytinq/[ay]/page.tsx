import type { Metadata } from 'next'
import Form from 'next/form'
import { notFound } from 'next/navigation'
import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import AutoSubmit from '@components/AutoSubmit'
import BrandName from '@components/BrandName'
import { ShareButton } from '@components/ComplaintActions'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { getPathname, Link } from '@i18n/navigation'
import { brandMood } from '@lib/mood'
import { lastMonths, monthRange } from '@lib/month'
import { firstComplaintAt, monthlyRanking, RANKING_MIN } from '@lib/queries'
import { counted, duration } from '@lib/site'

type Props = { params: Promise<{ ay: string }> }

async function load(params: Props['params']) {
    const range = monthRange((await params).ay)
    if (!range || range.from > Date.now()) notFound()
    const format = await getFormatter()
    return { range, name: format.dateTime(range.from + 15 * 86400000, { month: 'long', year: 'numeric' }) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { name } = await load(params)
    const t = await getTranslations('Ranking')
    return { title: `${t('title')}, ${name}`, description: t('intro') }
}

export default async function Page({ params }: Props) {
    const { range, name } = await load(params)
    const t = await getTranslations('Ranking')
    const tBrand = await getTranslations('Brands')
    const tComplaint = await getTranslations('Complaint')
    const tCategory = await getTranslations('Categories')
    const format = await getFormatter()
    const locale = await getLocale()
    const [brands, firstAt] = await Promise.all([monthlyRanking(range), firstComplaintAt()])
    const first = firstAt ?? Date.now()
    const months = lastMonths(24).filter((m) => m.to > first).reverse()
    const reply = (ms: number) => {
        const { unit, count } = duration(ms)
        return unit === 'underHour' ? tComplaint('underHour') : tBrand(unit, counted(count, locale))
    }
    return (
        <PageShell>
            <div className='flex flex-wrap items-end justify-between gap-5'>
                <div>
                    <PageTitle>{t('title')}</PageTitle>
                    <p className='mt-3 text-lg text-muted max-w-prose'>{t('intro')}</p>
                </div>
                <div className='flex flex-wrap items-center gap-3'>
                    <Form action={getPathname({ href: '/reytinq', locale })} scroll={false}>
                        <AutoSubmit key={range.month} name='ay' defaultValue={range.month} aria-label={t('month')} className='field !mt-0'>
                            {months.map((m) => <option key={m.month} value={m.month}>{format.dateTime(m.from + 15 * 86400000, { month: 'long', year: 'numeric' })}</option>)}
                        </AutoSubmit>
                    </Form>
                    <ShareButton title={`${t('title')}, ${name}`} />
                </div>
            </div>

            {brands.length === 0 && (
                <div className='text-center py-16 sm:py-24'>
                    <MoodFace level={1} className='w-24 mx-auto animate-pop' />
                    <p className='mt-6 text-lg'>{t('empty')}</p>
                </div>
            )}
            <ol className='grid gap-3 mt-10'>
                {brands.map((b, i) => (
                    <li key={b.slug} className='animate-rise' style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                        <Link href={`/markalar/${b.slug}`} className={`rankrow ${i === 0 ? 'bg-pink text-white' : i < 3 ? 'bg-violent' : 'graycard'}`}>
                            <span className='text-3xl sm:text-5xl font-extrabold tabular-nums w-9 sm:w-14 tracking-tight'>{i + 1}</span>
                            <MoodFace level={brandMood(b.total, b.resolved)} className='w-12 sm:w-14' />
                            <span className='min-w-0 flex-1'>
                                <span className={`block text-lg sm:text-xl font-semibold leading-snug break-words ${i === 0 ? 'on-pink' : ''}`}><BrandName name={b.name} verified={b.verified} /></span>
                                <span className={i === 0 ? '' : 'text-muted'}>{tCategory(b.category)}</span>
                            </span>
                            <span className='w-full sm:w-auto sm:text-right pl-13 sm:pl-0'>
                                <span className='block text-lg sm:text-xl font-semibold'>{t('reply', { time: reply(b.ms) })}</span>
                                <span className={i === 0 ? '' : 'text-muted'}>{t('share', { answered: Math.round(b.answered / b.total * 100), resolved: Math.round(b.resolved / b.total * 100) })}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
            <p className='mt-8 text-muted max-w-prose'>{t('rule', { min: RANKING_MIN })}</p>
        </PageShell>
    )
}
