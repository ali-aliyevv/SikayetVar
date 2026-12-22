import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { routing } from '@i18n/routing'
import { shareImage, size } from '@lib/og'

export { size }
export const contentType = 'image/png'
export const alt = 'ŞikayətVar'

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
    const { locale: value } = await params
    const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale
    const t = await getTranslations({ locale, namespace: 'Home' })
    return shareImage({ top: 'ŞikayətVar', title: t('question'), bottom: t('answer'), mood: 5 })
}
