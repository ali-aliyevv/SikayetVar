import { getFormatter, getTranslations } from 'next-intl/server'
import { answerRequest } from '@app/admin-actions'
import { SubmitButton } from '@components/Forms'
import MoodFace from '@components/MoodFace'
import { requireAdmin } from '@lib/auth'
import { brandRequests } from '@lib/queries'

export default async function Page() {
    await requireAdmin()
    const t = await getTranslations('Admin')
    const tCategory = await getTranslations('Categories')
    const format = await getFormatter()
    const requests = await brandRequests()
    if (!requests.length) return (
        <div className='text-center py-12'>
            <MoodFace level={0} className='w-24 mx-auto animate-pop' />
            <p className='mt-6 text-lg'>{t('noRequests')}</p>
        </div>
    )
    return (
        <>
            <p className='text-muted max-w-prose mb-7'>{t('requestsHint')}</p>
            <ul className='grid lg:grid-cols-2 gap-5'>
                {requests.map((r) => (
                    <li key={r.id} className='graycard !rounded-[28px] p-5 sm:p-7 flex flex-col'>
                        <p className='text-sm text-muted'>{r.kind === 'pro' ? t('wantsPro') : t('wantsRep')}, {format.dateTime(r.created_at, { dateStyle: 'medium' })}</p>
                        <h2 className='text-xl font-bold mt-1 break-words'>{r.brand_name}</h2>
                        <p className='text-muted'>{tCategory(r.category)}</p>
                        <p className='mt-4 whitespace-pre-line break-words'>{r.message}</p>
                        <p className='mt-4 text-sm break-all'>{r.name}, <a href={`mailto:${r.email}`} className='underline underline-offset-4'>{r.email}</a> ({r.email_verified_at ? t('emailOk') : t('emailWaiting')})</p>
                        <div className='flex flex-wrap gap-3 mt-auto pt-6'>
                            {(['approve', 'decline'] as const).map((action) => (
                                <form key={action} action={answerRequest}>
                                    <input type='hidden' name='id' value={r.id} /><input type='hidden' name='action' value={action} />
                                    <SubmitButton className={action === 'approve' ? 'pinkbutton' : 'graybutton'}>{action === 'decline' ? t('decline') : r.kind === 'pro' ? t('givePro') : t('makeRep')}</SubmitButton>
                                </form>
                            ))}
                        </div>
                    </li>
                ))}
            </ul>
        </>
    )
}
