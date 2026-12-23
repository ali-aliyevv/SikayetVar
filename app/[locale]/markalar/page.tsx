import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import BrandName from '@components/BrandName'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { Link } from '@i18n/navigation'
import { brandMood } from '@lib/mood'
import { listBrands } from '@lib/queries'
import { counted, formatNumber } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Brands'))('title') }
}

export default async function Page() {
    const t = await getTranslations('Brands')
    const tCategory = await getTranslations('Categories')
    const locale = await getLocale()
    const brands = await listBrands()
    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            {brands.length > 0
                ? <p className='mt-3 text-muted'>{t('moodHint')}</p>
                : <p className='mt-8'>{t('empty')}</p>}
            <div className='complaintgrid mt-10'>
                {brands.map((b) => {
                    const percent = Math.round((b.resolved / b.total) * 100)
                    return (
                        <Link key={b.id} href={`/markalar/${b.slug}`} className='brandcard'>
                            <span className='flex items-center gap-4'>
                                <MoodFace level={brandMood(b.total, b.resolved)} className='w-14' />
                                <span className='min-w-0'>
                                    <span className='block text-xl font-semibold leading-snug break-words'><BrandName name={b.name} verified={b.verified} /></span>
                                    <span className='block text-muted'>{tCategory(b.category)}</span>
                                </span>
                            </span>
                            <span className='flex justify-between gap-4 mt-6'>
                                <span>{t('complaints', counted(b.total, locale))}</span>
                                <span className='text-muted'>{t('resolved', { n: formatNumber(b.resolved, locale) })}</span>
                            </span>
                            <span className='block h-2 mt-2 rounded-full bg-canvas overflow-hidden' aria-hidden='true'>
                                <span className='meter block h-full rounded-full bg-iris' style={{ width: `${percent}%` }} />
                            </span>
                        </Link>
                    )
                })}
            </div>
        </PageShell>
    )
}
