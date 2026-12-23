import { getLocale, getTranslations } from 'next-intl/server'
import AdminFilter from '@components/AdminFilter'
import { BrandForm } from '@components/AdminForms'
import BrandName from '@components/BrandName'
import { CloseIcon } from '@components/icons'
import Pager from '@components/Pager'
import { Link } from '@i18n/navigation'
import { requireAdmin } from '@lib/auth'
import { pageHref, readParams, type Search } from '@lib/params'
import { adminBrands, isPro, pagesOf } from '@lib/queries'
import { counted } from '@lib/site'

export default async function Page({ searchParams }: { searchParams: Search }) {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tBrand = await getTranslations('Brands')
    const tCategory = await getTranslations('Categories')
    const locale = await getLocale()
    const { value, page } = await readParams(searchParams)
    const q = value('q')
    const { items, total } = await adminBrands({ q, page })
    const until = (at: number | null) => (at ? new Date(at + 4 * 3600000).toISOString().slice(0, 10) : '')
    return (
        <>
            <details className='graycard !rounded-[28px] p-5 sm:p-7 mb-8 group'>
                <summary className='flex items-center justify-between gap-4 text-lg font-bold'>{t('newBrand')} <CloseIcon className='w-6 h-6 rotate-45 transition-transform duration-300 group-open:rotate-0' /></summary>
                <BrandForm key={total} />
            </details>
            <AdminFilter href='/admin/markalar' q={q} placeholder={t('findBrand')} />
            {items.length === 0 && <p className='text-muted'>{t('nothing')}</p>}
            <ul>
                {items.map((b) => (
                    <li key={b.id} className='border-t border-line'>
                        <details>
                            <summary className='flex flex-wrap items-center gap-x-4 gap-y-1 py-4'>
                                <span className='font-semibold break-words'><BrandName name={b.name} verified={b.verified} /></span>
                                <span className='text-sm text-muted'>{tCategory(b.category)}, {tBrand('complaints', counted(b.total, locale))}</span>
                                {isPro(b) && <span className='rounded-full bg-violent text-iristext text-sm font-semibold px-3 py-0.5'>Pro</span>}
                                <span className='ml-auto text-muted underline underline-offset-4'>{t('edit')}</span>
                            </summary>
                            <div className='pb-7'>
                                <BrandForm brand={{ id: b.id, name: b.name, category: b.category, website: b.website, verified: b.verified, plan: isPro(b) ? 'pro' : 'free', until: until(b.plan_until) }} />
                                {(b.total > 0 || !!b.verified) && <Link href={`/markalar/${b.slug}`} className='inline-block mt-4 text-muted underline underline-offset-4 py-1.5'>{t('openBrand')}</Link>}
                            </div>
                        </details>
                    </li>
                ))}
            </ul>
            <Pager page={page} pages={pagesOf(total)} href={pageHref('/admin/markalar', { q })} />
        </>
    )
}
