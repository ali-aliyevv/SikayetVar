import type { Metadata } from 'next'
import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import { cancelInvites, removeFromTeam } from '@app/brand-actions'
import BarList from '@components/BarList'
import BrandName from '@components/BrandName'
import { InviteForm } from '@components/BrandForms'
import { SubmitButton } from '@components/Forms'
import MonthChart from '@components/MonthChart'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import StatGrid from '@components/StatGrid'
import { FileIcon, StarIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { requireRep } from '@lib/auth'
import { brandMood, complaintMood } from '@lib/mood'
import { monthChartData } from '@lib/chart'
import { brandById, brandRegions, brandReplyTime, categoryAverage, isPro, teamOf, waitingComplaints } from '@lib/queries'
import { regionById } from '@lib/regions'
import { counted, duration, formatNumber, TEAM_LIMIT } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Dashboard'))('title'), robots: { index: false } }
}

export default async function Page() {
    const user = await requireRep()
    const brand = (await brandById(user.brand_id))!
    const t = await getTranslations('Dashboard')
    const tBrand = await getTranslations('Brands')
    const tComplaint = await getTranslations('Complaint')
    const format = await getFormatter()
    const locale = await getLocale()
    const pro = isPro(brand)
    const [waiting, replyTime, average, regions, team] = await Promise.all([
        waitingComplaints(brand.id),
        brandReplyTime(brand.id),
        pro ? categoryAverage(brand.category, brand.id) : undefined,
        pro ? brandRegions(brand.id) : [],
        pro ? teamOf(brand.id) : [],
    ])

    const time = (ms: number | null | undefined) => {
        if (ms === null || ms === undefined) return undefined
        const { unit, count } = duration(ms)
        return unit === 'underHour' ? tComplaint('underHour') : tBrand(unit, counted(count, locale))
    }
    const compare = (value: string | undefined) => pro ? value && t('average', { value }) : undefined
    return (
        <PageShell>
            <div className='flex flex-wrap items-center gap-5 sm:gap-7'>
                <MoodFace level={brandMood(brand.total, brand.resolved)} className='w-20 sm:w-24 animate-pop' />
                <div className='min-w-0'>
                    <PageTitle><BrandName name={brand.name} verified={brand.verified} /></PageTitle>
                    <p className='mt-1 text-lg text-muted'>{t('title')}{pro && ', Pro'}</p>
                </div>
                <div className='flex flex-wrap gap-3 sm:ml-auto'>
                    {brand.total > 0 && <Link href={`/markalar/${brand.slug}`} className='graybutton'>{t('publicPage')}</Link>}
                    {pro
                        ? <a href='/api/export' className='graybutton' download><FileIcon /> {t('export')}</a>
                        : <Link href='/markalar-ucun' className='pinkbutton'>{t('getPro')}</Link>}
                </div>
            </div>
            <div className='mt-10'>
                <StatGrid items={[
                    { name: t('waiting'), value: formatNumber(waiting.length, locale) },
                    { name: tBrand('statReply'), value: time(replyTime) ?? tBrand('none'), note: compare(time(average?.ms)) },
                    { name: tBrand('statResolved'), value: brand.total ? `${Math.round(brand.resolved / brand.total * 100)}%` : tBrand('none'), note: compare(average?.share === null || !average ? undefined : `${Math.round(average.share)}%`) },
                    { name: tBrand('statRating'), value: brand.rating === null ? tBrand('none') : <span className='inline-flex items-center gap-2'>{brand.rating.toFixed(1)} <StarIcon className='w-7 h-7 text-star' /></span>, note: compare(average?.rating?.toFixed(1)) },
                ]} />
            </div>

            <h2 className='text-gray text-3xl font-bold mt-14'>{t('waitingTitle')}</h2>
            {waiting.length === 0 && <p className='mt-4 text-muted'>{t('allAnswered')}</p>}
            <ul className='mt-5'>
                {waiting.map((c) => (
                    <li key={c.id} className='flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-4'>
                        <MoodFace level={complaintMood(c)} className='w-10' />
                        <div className='min-w-0 flex-1 basis-56'>
                            <p className='font-semibold break-words'>{c.title}</p>
                            <p className='text-sm text-muted'>{c.author}, {format.relativeTime(c.created_at, Date.now())}{c.supports > 0 && `, ${tComplaint('supporters', counted(c.supports, locale))}`}</p>
                        </div>
                        <Link href={`/sikayetler/${c.id}#cavab`} className='pinkbutton'>{t('reply')}</Link>
                    </li>
                ))}
            </ul>

            <div className={`grid gap-6 mt-12 items-start ${pro ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
                <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                    <h2 className='text-xl font-bold mb-5'>{t('byMonth')}</h2>
                    <MonthChart data={await monthChartData(pro ? 12 : 6, brand.id)} />
                </section>
                {pro && (
                    <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                        <h2 className='text-xl font-bold mb-5'>{t('byRegion')}</h2>
                        {regions.length
                            ? <BarList items={regions.map((r) => ({ name: regionById(r.region)?.[locale] ?? r.region, value: r.n }))} />
                            : <p className='text-muted'>{t('noRegions')}</p>}
                    </section>
                )}
            </div>

            {pro && (
                <section className='graycard !rounded-[28px] p-5 sm:p-8 mt-6'>
                    <h2 className='text-xl font-bold'>{t('team')}</h2>
                    <p className='mt-2 text-muted max-w-prose'>{t('teamHint', { max: TEAM_LIMIT })}</p>
                    <div className='grid lg:grid-cols-2 gap-x-12 gap-y-6 mt-5 items-start'>
                        <ul>
                            {team.map((m) => (
                                <li key={m.id} className='flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 min-h-17'>
                                    <span className='min-w-0'>
                                        <span className='block font-semibold break-words'>{m.name}</span>
                                        <span className='block text-sm text-muted break-all'>{m.email}</span>
                                    </span>
                                    {m.brand_owner ? <span className='text-sm text-muted'>{t('owner')}</span> : !!user.brand_owner && (
                                        <form action={removeFromTeam}><input type='hidden' name='user' value={m.id} /><SubmitButton className='graybutton'>{t('remove')}</SubmitButton></form>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {!!user.brand_owner && (
                            <div>
                                <InviteForm />
                                <form action={cancelInvites} className='mt-3'><button className='text-sm text-muted underline underline-offset-4 min-h-11'>{t('cancelInvites')}</button></form>
                            </div>
                        )}
                    </div>
                </section>
            )}
        </PageShell>
    )
}
