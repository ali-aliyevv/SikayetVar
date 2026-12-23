import type { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import { answerInvite } from '@app/account-actions'
import { SubmitButton } from '@components/Forms'
import MarkRead from '@components/MarkRead'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { Link } from '@i18n/navigation'
import { requireUser } from '@lib/auth'
import { noticeHref, type NoticeKind } from '@lib/notify'
import { notificationsFor } from '@lib/queries'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Notices'))('title'), robots: { index: false } }
}

// Hər xəbərin öz əhvalı var.
const FACES: Partial<Record<NoticeKind, number>> = { comment: 1, followed: 2, support: 2, brandNew: 3, hidden: 4, declined: 3 }

export default async function Page() {
    const user = await requireUser('/bildirisler')
    const t = await getTranslations('Notices')
    const format = await getFormatter()
    const notices = await notificationsFor(user.id)
    return (
        <PageShell>
            <MarkRead />
            <PageTitle>{t('title')}</PageTitle>
            {notices.length === 0 && <p className='mt-6 text-muted'>{t('empty')}</p>}
            <ul className='grid gap-3 mt-9 max-w-4xl'>
                {notices.map((n) => {
                    const kind = n.kind as NoticeKind
                    return (
                        <li key={n.id} className={`relative rounded-3xl p-4 sm:p-5 flex flex-wrap items-center gap-4 transition-colors ${n.read_at ? 'graycard' : 'bg-violent border border-transparent'}`}>
                            <MoodFace level={FACES[kind] ?? 0} className='w-11' />
                            <div className='flex-1 min-w-[min(100%,200px)]'>
                                <p className={`break-words ${n.read_at ? '' : 'font-semibold'}`}>
                                    {kind === 'invite'
                                        ? t(kind, { actor: n.actor, brand: n.brand ?? '', title: '' })
                                        : <Link href={noticeHref(n)} className='after:absolute after:inset-0 after:rounded-3xl'>{t(kind, { brand: n.brand ?? '', title: n.title ?? '', actor: n.actor })}</Link>}
                                </p>
                                <p className='text-sm text-muted mt-0.5'>{format.relativeTime(n.created_at, Date.now())}</p>
                            </div>
                            {!!n.invited && (
                                <form action={answerInvite} className='flex flex-wrap gap-2'>
                                    <input type='hidden' name='brand' value={n.brand_id!} />
                                    <SubmitButton className='graybutton'>{t('decline')}</SubmitButton>
                                    <button name='accept' value='1' className='pinkbutton'>{t('accept')}</button>
                                </form>
                            )}
                        </li>
                    )
                })}
            </ul>
        </PageShell>
    )
}
