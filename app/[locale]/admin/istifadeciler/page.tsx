import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import { toggleBlock } from '@app/admin-actions'
import AdminFilter from '@components/AdminFilter'
import { AssignBrandForm } from '@components/AdminForms'
import { SubmitButton } from '@components/Forms'
import Pager from '@components/Pager'
import { requireAdmin } from '@lib/auth'
import { pageHref, readParams, type Search } from '@lib/params'
import { adminUsers, allBrands, pagesOf } from '@lib/queries'
import { counted, initial } from '@lib/site'

const ROLES = ['user', 'brand', 'admin', 'blocked'] as const

export default async function Page({ searchParams }: { searchParams: Search }) {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tBrand = await getTranslations('Brands')
    const format = await getFormatter()
    const locale = await getLocale()
    const { value, page } = await readParams(searchParams)
    const q = value('q')
    const role = ROLES.find((r) => r === value('role')) ?? ''
    const { items, total } = await adminUsers({ q, role, page, id: parseInt(value('id')) || 0 })
    return (
        <>
            <AdminFilter href='/admin/istifadeciler' q={q} placeholder={t('findUser')} select={{
                name: 'role', label: t('role'), value: role,
                options: [['', t('everyone')], ...ROLES.map((r) => [r, t(`role_${r}`)] as [string, string])],
            }} />
            {items.length === 0 && <p className='text-muted'>{t('nothing')}</p>}
            <ul>
                {items.map((u) => (
                    <li key={u.id} className='flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-4'>
                        <span className='profilephoto bg-violent' aria-hidden='true'>{initial(u.name)}</span>
                        <div className='min-w-0 flex-1 basis-56'>
                            <p className='font-semibold break-words'>{u.name} {u.role !== 'user' && <span className='font-normal text-iristext'>({u.brand ?? t(`role_${u.role as 'admin'}`)})</span>}</p>
                            <p className='text-sm text-muted break-all'>{u.email}, {u.email_verified_at ? t('emailOk') : t('emailWaiting')}</p>
                            <p className='text-sm text-muted'>{t('joined', { date: format.dateTime(u.created_at, { dateStyle: 'medium' }) })}, {tBrand('complaints', counted(u.complaints, locale))}</p>
                            {u.blocked_at && <p className='text-sm text-bad'>{t('blockedAt', { date: format.dateTime(u.blocked_at, { dateStyle: 'medium' }) })}</p>}
                        </div>
                        {u.role !== 'admin' && (
                            <form action={toggleBlock} className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                                <input type='hidden' name='user' value={u.id} />
                                {!u.blocked_at && u.complaints > 0 && <label className='flex items-center gap-2.5 text-sm min-h-11'><input type='checkbox' name='hideAll' className='checkbox' /> {t('hideAll')}</label>}
                                <SubmitButton className='graybutton'>{u.blocked_at ? t('unblock') : t('block')}</SubmitButton>
                            </form>
                        )}
                    </li>
                ))}
            </ul>
            <Pager page={page} pages={pagesOf(total)} href={pageHref('/admin/istifadeciler', { q, role })} />
            <section className='graycard !rounded-[28px] p-5 sm:p-8 mt-14'>
                <h2 className='text-xl font-bold'>{t('reps')}</h2>
                <p className='mt-2 text-muted max-w-prose'>{t('repsHint')}</p>
                <AssignBrandForm brands={await allBrands()} />
            </section>
        </>
    )
}
