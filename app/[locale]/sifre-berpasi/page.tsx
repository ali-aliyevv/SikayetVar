import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import FormCard from '@components/FormCard'
import { ForgotForm, ResetForm } from '@components/Forms'

// Ünvanda birdəfəlik açar olur: axtarışa düşməsin və başqa saytlara ötürülməsin.
export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Account'))('resetTitle'), robots: { index: false }, referrer: 'no-referrer' }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
    const { token } = await searchParams
    const t = await getTranslations('Account')
    return typeof token === 'string'
        ? <FormCard title={t('newPassword')} text={t('newPasswordText')}><ResetForm token={token} /></FormCard>
        : <FormCard title={t('resetTitle')} text={t('resetText')}><ForgotForm /></FormCard>
}
