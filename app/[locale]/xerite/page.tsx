import type { Metadata } from 'next'
import Form from 'next/form'
import { getLocale, getTranslations } from 'next-intl/server'
import AutoSubmit from '@components/AutoSubmit'
import BarList from '@components/BarList'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import RegionMap, { type RegionPoint } from '@components/RegionMap'
import { getPathname, Link } from '@i18n/navigation'
import { regionCounts } from '@lib/queries'
import { regionById } from '@lib/regions'
import { CATEGORIES, isCategory } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('Map')
    return { title: t('title'), description: t('intro') }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
    const value = String((await searchParams).category ?? '')
    const category = isCategory(value) ? value : ''
    const t = await getTranslations('Map')
    const tList = await getTranslations('List')
    const tHome = await getTranslations('Home')
    const tCategory = await getTranslations('Categories')
    const locale = await getLocale()

    // Sorğu saya görə sıralanıb: rayonun ilk sətri orada ən çox rast gəlinən kateqoriyadır.
    const points = new Map<string, RegionPoint>()
    for (const row of await regionCounts(category)) {
        if (!regionById(row.region)) continue
        const known = points.get(row.region)
        if (known) known.total += row.n
        else points.set(row.region, {
            id: row.region, total: row.n, top: tCategory(row.category),
            href: `/sikayetler?${new URLSearchParams({ region: row.region, ...(category && { category }) })}`,
        })
    }
    const list = [...points.values()].sort((a, b) => b.total - a.total)
    return (
        <PageShell>
            <div className='flex flex-wrap items-end justify-between gap-5'>
                <div>
                    <PageTitle>{t('title')}</PageTitle>
                    <p className='mt-3 text-lg text-muted max-w-prose'>{t('intro')}</p>
                </div>
                <Form action={getPathname({ href: '/xerite', locale })} scroll={false} className='w-full sm:w-64'>
                    <AutoSubmit key={category} name='category' defaultValue={category} aria-label={tList('category')} className='field !mt-0'>
                        <option value=''>{tList('allCategories')}</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{tCategory(c)}</option>)}
                    </AutoSubmit>
                </Form>
            </div>
            <div className='grid lg:grid-cols-[minmax(0,1fr)_320px] gap-10 items-start mt-10'>
                <RegionMap key={category} points={list} />
                {list.length > 0 ? (
                    <section>
                        <h2 className='text-xl font-bold mb-5'>{t('list')}</h2>
                        <BarList items={list.slice(0, 12).map((p) => ({ name: regionById(p.id)![locale], value: p.total, href: p.href }))} />
                    </section>
                ) : (
                    <div className='text-center'>
                        <MoodFace level={1} className='w-20 mx-auto animate-pop' />
                        <p className='mt-5'>{t('empty')}</p>
                        <Link href='/sikayet-yaz' className='pinkbutton mt-6'>{tHome('write')}</Link>
                    </div>
                )}
            </div>
        </PageShell>
    )
}
