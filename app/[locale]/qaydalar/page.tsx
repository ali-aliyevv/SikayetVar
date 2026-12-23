import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import LegalPage from '@components/LegalPage'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Terms'))('title') }
}

const SECTIONS = [1, 2, 3, 4, 5, 6] as const

export default async function Page() {
    const t = await getTranslations('Terms')
    return (
        <LegalPage
            title={t('title')} updated={t('updated')} intro={t('intro')} contact={t('contact')}
            sections={SECTIONS.map((n) => ({ title: t(`s${n}`), text: t(`s${n}Text`) }))}
        />
    )
}
