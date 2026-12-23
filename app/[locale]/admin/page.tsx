import { getLocale, getTranslations } from 'next-intl/server'
import BarList from '@components/BarList'
import MonthChart from '@components/MonthChart'
import StatGrid from '@components/StatGrid'
import { requireAdmin } from '@lib/auth'
import { monthChartData } from '@lib/chart'
import { adminStats, categoryCounts } from '@lib/queries'
import { formatNumber } from '@lib/site'

export default async function Page() {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tCategory = await getTranslations('Categories')
    const locale = await getLocale()
    const stats = await adminStats()
    const n = (value: number) => formatNumber(value, locale)
    return (
        <>
            <StatGrid items={[
                { name: t('statUsers'), value: n(stats.users), note: t('newUsers', { n: n(stats.newUsers) }) },
                { name: t('statComplaints'), value: n(stats.complaints) },
                { name: t('statWaiting'), value: n(stats.waiting) },
                { name: t('statReports'), value: n(stats.reports) },
            ]} />
            <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 mt-6 items-start'>
                <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                    <h2 className='text-xl font-bold mb-5'>{t('byMonth')}</h2>
                    <MonthChart data={await monthChartData(12)} />
                </section>
                <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                    <h2 className='text-xl font-bold mb-5'>{t('byCategory')}</h2>
                    <BarList items={(await categoryCounts()).map((c) => ({ name: tCategory(c.category), value: c.n, href: `/sikayetler?category=${c.category}` }))} />
                </section>
            </div>
        </>
    )
}
