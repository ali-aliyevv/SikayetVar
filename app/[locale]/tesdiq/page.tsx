import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import FormCard from '@components/FormCard'
import { VerifyForm } from '@components/Forms'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Account'))('verifyTitle'), robots: { index: false }, referrer: 'no-referrer' }
}

// Təsdiq düymə ilədir: poçt proqramları linki özləri açanda hesab təsdiqlənməsin.
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
    const { token } = await searchParams
    const t = await getTranslations('Account')
    return <FormCard title={t('verifyTitle')} text={t('verifyText')}><VerifyForm token={typeof token === 'string' ? token : ''} /></FormCard>
}
