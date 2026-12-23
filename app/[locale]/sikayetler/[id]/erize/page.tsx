import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import Letter from '@components/Letter'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { BackIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { requireUser } from '@lib/auth'
import { siteOrigin } from '@lib/mail'
import { commentsFor, complaintById } from '@lib/queries'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Letter'))('title'), robots: { index: false } }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    if (!/^\d{1,15}$/.test(id)) notFound()
    const user = await requireUser(`/sikayetler/${id}/erize`)
    const complaint = await complaintById(Number(id))
    if (complaint?.user_id !== user.id) notFound()
    const t = await getTranslations('Letter')
    const format = await getFormatter({ locale: 'az' })
    const date = (at: number) => format.dateTime(at, { day: '2-digit', month: '2-digit', year: 'numeric' })
    return (
        <PageShell>
            <div className='print:hidden'>
                <Link href={`/sikayetler/${complaint.id}`} className='navlink gap-2 text-muted'><BackIcon /> {t('back')}</Link>
                <div className='mt-4'><PageTitle>{t('title')}</PageTitle></div>
                <p className='mt-3 text-lg text-muted max-w-prose'>{t('intro')}</p>
            </div>
            <Letter
                brand={complaint.brand} title={complaint.title} body={complaint.body} written={date(complaint.created_at)} today={date(Date.now())}
                link={`${await siteOrigin()}/sikayetler/${complaint.id}`} replied={(await commentsFor(complaint.id)).some((c) => c.official)}
            />
        </PageShell>
    )
}
