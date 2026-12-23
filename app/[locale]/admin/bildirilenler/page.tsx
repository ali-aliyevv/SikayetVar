import { getLocale, getTranslations } from 'next-intl/server'
import { handleReport } from '@app/admin-actions'
import { SubmitButton } from '@components/Forms'
import MoodFace from '@components/MoodFace'
import { Link } from '@i18n/navigation'
import { requireAdmin } from '@lib/auth'
import { reportGroups } from '@lib/queries'
import { counted } from '@lib/site'

export default async function Page() {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tReport = await getTranslations('Report')
    const locale = await getLocale()
    const groups = await reportGroups()
    if (!groups.length) return (
        <div className='text-center py-12'>
            <MoodFace level={0} className='w-24 mx-auto animate-pop' />
            <p className='mt-6 text-lg'>{t('noReports')}</p>
        </div>
    )
    return (
        <>
            <p className='text-muted max-w-prose mb-7'>{t('reportsHint')}</p>
            <ul className='grid lg:grid-cols-2 gap-5'>
                {groups.map((g) => (
                    <li key={`${g.complaint_id}-${g.comment_id}`} className='graycard !rounded-[28px] p-5 sm:p-7 flex flex-col'>
                        <p className='flex flex-wrap items-center gap-2'>
                            <b className='mr-1'>{t('reportCount', counted(g.n, locale))}</b>
                            {g.reasons.map((r) => <span key={r} className='rounded-full bg-violent text-iristext text-sm font-medium px-3 py-1'>{tReport(r)}</span>)}
                        </p>
                        <p className='mt-4 text-sm text-muted'>{g.comment_id ? t('commentBy', { name: g.author }) : t('complaintBy', { name: g.author })}</p>
                        <Link href={`/sikayetler/${g.complaint_id}`} className='font-semibold text-lg leading-snug break-words hover:underline underline-offset-4'>{g.title}</Link>
                        <p className='mt-2 whitespace-pre-line break-words line-clamp-6'>{g.text}</p>
                        {g.notes.map((n, i) => <p key={i} className='mt-3 text-sm text-muted break-words'>{t('note', { text: n })}</p>)}
                        <div className='flex flex-wrap gap-3 mt-auto pt-6'>
                            {([['remove', 'pinkbutton', g.comment_id ? t('removeComment') : t('hide')], ['keep', 'graybutton', t('keep')]] as const).map(([action, style, label]) => (
                                <form key={action} action={handleReport}>
                                    <input type='hidden' name='id' value={g.complaint_id} />
                                    {g.comment_id && <input type='hidden' name='commentId' value={g.comment_id} />}
                                    <input type='hidden' name='action' value={action} />
                                    <SubmitButton className={style}>{label}</SubmitButton>
                                </form>
                            ))}
                            <Link href={`/admin/istifadeciler?id=${g.author_id}`} className='navlink text-muted'>{t('author')}</Link>
                        </div>
                    </li>
                ))}
            </ul>
        </>
    )
}
