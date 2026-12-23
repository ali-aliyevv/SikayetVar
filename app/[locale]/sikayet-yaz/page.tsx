import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import ComplaintForm from '@components/ComplaintForm'
import { ResendForm } from '@components/Forms'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { requireUser } from '@lib/auth'
import { mailReady } from '@lib/mail'
import { listBrands } from '@lib/queries'
import { regionOptions } from '@lib/regions'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Write'))('title') }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ marka?: string | string[] }> }) {
    const { marka: value } = await searchParams
    const marka = typeof value === 'string' ? value.slice(0, 60) : undefined
    const user = await requireUser(marka ? `/sikayet-yaz?marka=${encodeURIComponent(marka)}` : '/sikayet-yaz')
    const t = await getTranslations('Write')
    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            <p className='mt-3 mb-9 text-lg text-muted'>{t('intro')}</p>
            {mailReady && !user.email_verified_at && (
                <div className='graycard !rounded-3xl p-5 mb-6 flex flex-wrap items-center gap-x-8 gap-y-4'>
                    <p className='flex-1 min-w-60 max-w-prose'>{t('verifyFirst')}</p>
                    <ResendForm />
                </div>
            )}
            <ComplaintForm brand={marka} author={user.name} regions={regionOptions(await getLocale())} brands={(await listBrands()).map(({ name, category }) => ({ name, category }))} />
        </PageShell>
    )
}
