import { getFormatter, getTranslations } from 'next-intl/server'
import { toggleHidden } from '@app/admin-actions'
import AdminFilter from '@components/AdminFilter'
import { SubmitButton } from '@components/Forms'
import MoodFace from '@components/MoodFace'
import Pager from '@components/Pager'
import { Link } from '@i18n/navigation'
import { requireAdmin } from '@lib/auth'
import { complaintMood } from '@lib/mood'
import { pageHref, readParams, type Search } from '@lib/params'
import { adminComplaints, pagesOf } from '@lib/queries'
import { isStatus, STATUSES } from '@lib/site'

export default async function Page({ searchParams }: { searchParams: Search }) {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tList = await getTranslations('List')
    const tStatus = await getTranslations('Status')
    const format = await getFormatter()
    const { value, page } = await readParams(searchParams)
    const q = value('q')
    const status = isStatus(value('status')) || value('status') === 'hidden' ? value('status') : ''
    const { items, total } = await adminComplaints({ q, status, page })
    return (
        <>
            <AdminFilter href='/admin/sikayetler' q={q} placeholder={t('findComplaint')} select={{
                name: 'status', label: tList('status'), value: status,
                options: [['', tList('allStatuses')], ...STATUSES.map((s) => [s, tStatus(s)] as [string, string]), ['hidden', t('hidden')]],
            }} />
            {items.length === 0 && <p className='text-muted'>{t('nothing')}</p>}
            <ul>
                {items.map((c) => (
                    <li key={c.id} className='flex items-center gap-4 border-t border-line py-3'>
                        <MoodFace level={complaintMood(c)} className='w-9' />
                        <div className={`min-w-0 flex-1 ${c.hidden ? 'opacity-60' : ''}`}>
                            <Link href={`/sikayetler/${c.id}`} className='font-semibold break-words hover:underline underline-offset-4'>{c.title}</Link>
                            <p className='text-sm text-muted'>{c.brand}, {c.author}, {format.dateTime(c.created_at, { dateStyle: 'medium' })}, {c.hidden ? t('hidden') : tStatus(c.status)}</p>
                        </div>
                        <form action={toggleHidden}>
                            <input type='hidden' name='id' value={c.id} />
                            <SubmitButton className='graybutton'>{c.hidden ? t('show') : t('hide')}</SubmitButton>
                        </form>
                    </li>
                ))}
            </ul>
            <Pager page={page} pages={pagesOf(total)} href={pageHref('/admin/sikayetler', { q, status })} />
        </>
    )
}
