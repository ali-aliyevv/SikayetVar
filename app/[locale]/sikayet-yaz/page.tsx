import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import ComplaintForm from '@components/ComplaintForm'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { requireUser } from '@lib/auth'
import { listBrands } from '@lib/queries'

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
            <ComplaintForm brand={marka} author={user.name} brands={listBrands().map(({ name, category }) => ({ name, category }))} />
        </PageShell>
    )
}
