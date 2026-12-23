import type { Metadata } from 'next'
import Form from 'next/form'
import { getLocale, getTranslations } from 'next-intl/server'
import AutoSubmit from '@components/AutoSubmit'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import Pager from '@components/Pager'
import SearchBox from '@components/SearchBox'
import MoodFace from '@components/MoodFace'
import { getPathname, Link } from '@i18n/navigation'
import { listComplaints } from '@lib/queries'
import { regionOptions } from '@lib/regions'
import { CATEGORIES, counted, STATUSES } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('List'))('title') }
}

type Search = Record<string, string | string[] | undefined>

export default async function Page(props: { searchParams: Promise<Search> }) {
    const searchParams = await props.searchParams
    const locale = await getLocale()
    const t = await getTranslations('List')
    const tCategory = await getTranslations('Categories')
    const tStatus = await getTranslations('Status')
    const tHome = await getTranslations('Home')

    const value = (key: string) => {
        const v = searchParams[key]
        return ((Array.isArray(v) ? v[0] : v) ?? '').slice(0, 100)
    }
    const filter = { q: value('q'), category: value('category'), status: value('status'), region: value('region'), sort: value('sort') }
    const active = Object.entries(filter).filter(([, v]) => v)
    const { items, total, page, pages } = await listComplaints({ ...filter, page: parseInt(value('page')) })

    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            {/* key: filtr linklə dəyişəndə sahələr yeni dəyəri göstərsin */}
            <Form
                key={JSON.stringify(filter)}
                action={getPathname({ href: '/sikayetler', locale })}
                scroll={false}
                className='relative z-20 bg-pink rounded-[28px] p-4 sm:p-5 mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-3'
            >
                <SearchBox defaultValue={filter.q} className='sm:col-span-2 lg:col-span-4' />
                <AutoSubmit name='category' defaultValue={filter.category} aria-label={t('category')} className='filterselect'>
                    <option value=''>{t('allCategories')}</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{tCategory(c)}</option>)}
                </AutoSubmit>
                <AutoSubmit name='status' defaultValue={filter.status} aria-label={t('status')} className='filterselect'>
                    <option value=''>{t('allStatuses')}</option>
                    {STATUSES.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}
                </AutoSubmit>
                <AutoSubmit name='region' defaultValue={filter.region} aria-label={t('region')} className='filterselect'>
                    <option value=''>{t('allRegions')}</option>
                    {regionOptions(locale).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </AutoSubmit>
                <AutoSubmit name='sort' defaultValue={filter.sort} aria-label={t('sort')} className='filterselect'>
                    <option value=''>{t('newest')}</option>
                    <option value='meshur'>{t('popular')}</option>
                    <option value='esebi'>{t('angriest')}</option>
                </AutoSubmit>
            </Form>

            {total > 0 ? (
                <>
                    <div className='flex flex-wrap items-center gap-x-5 mt-7 min-h-11 text-muted'>
                        <p role='status'>{t('count', counted(total, locale))}</p>
                        {active.length > 0 && <Link href='/sikayetler' scroll={false} className='underline underline-offset-4 py-2.5'>{t('clear')}</Link>}
                    </div>
                    <div className='complaintgrid mt-3'>
                        {items.map((c) => <Minicomplaint key={c.id} complaint={c} />)}
                    </div>
                </>
            ) : (
                <div className='text-center py-16 sm:py-24'>
                    <MoodFace level={2} className='w-24 mx-auto animate-pop' />
                    <p role='status' className='mt-6 text-lg'>{t('empty')}</p>
                    <div className='flex flex-wrap justify-center gap-3 mt-7'>
                        {active.length > 0 && <Link href='/sikayetler' className='graybutton'>{t('clear')}</Link>}
                        <Link href='/sikayet-yaz' className='pinkbutton'>{tHome('write')}</Link>
                    </div>
                </div>
            )}
            <Pager page={page} pages={pages} href={(n) => `/sikayetler?${new URLSearchParams([...active, ['page', String(n)]])}`} />
        </PageShell>
    )
}
