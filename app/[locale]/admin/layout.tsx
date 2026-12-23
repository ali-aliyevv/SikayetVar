import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import AdminTabs from '@components/AdminTabs'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { requireAdmin } from '@lib/auth'
import { adminStats } from '@lib/queries'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Admin'))('title'), robots: { index: false } }
}

// Hər səhifə icazəni özü də yoxlayır: layout səhifələr arasında yenidən işləməyə bilər.
export default async function Layout({ children }: { children: React.ReactNode }) {
    await requireAdmin()
    const { reports, requests } = await adminStats()
    return (
        <PageShell>
            <PageTitle>{(await getTranslations('Admin'))('title')}</PageTitle>
            <AdminTabs waiting={{ reports, requests }} />
            {children}
        </PageShell>
    )
}
