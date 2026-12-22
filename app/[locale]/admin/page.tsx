import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import { toggleHidden } from '@app/actions'
import { AssignBrandForm, SubmitButton } from '@components/Forms'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { Link } from '@i18n/navigation'
import { currentUser } from '@lib/auth'
import { all } from '@lib/db'
import { complaintMood } from '@lib/mood'
import { allBrands, recentForAdmin } from '@lib/queries'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Admin'))('title'), robots: { index: false } }
}

export default async function Page() {
    if ((await currentUser())?.role !== 'admin') notFound()
    const t = await getTranslations('Admin')
    const tStatus = await getTranslations('Status')
    const format = await getFormatter()
    const reps = all<{ id: number, name: string, email: string, brand: string }>(
        "SELECT u.id, u.name, u.email, b.name AS brand FROM users u JOIN brands b ON b.id = u.brand_id WHERE u.role = 'brand' ORDER BY b.name"
    )
    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            <section className='graycard !rounded-[28px] p-5 sm:p-8 mt-9'>
                <h2 className='text-xl font-bold'>{t('reps')}</h2>
                <p className='mt-2 text-muted max-w-prose'>{t('repsHint')}</p>
                <AssignBrandForm key={reps.map((r) => r.id + r.brand).join()} brands={allBrands()} />
                <ul className='mt-6 grid gap-1.5'>{reps.map((r) => <li key={r.id} className='break-words'><span className='font-semibold'>{r.brand}</span>: {r.name} ({r.email})</li>)}</ul>
            </section>

            <h2 className='text-xl font-bold mt-14'>{t('latest')}</h2>
            <ul className='mt-4'>
                {recentForAdmin().map((c) => (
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
        </PageShell>
    )
}
