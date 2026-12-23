import { hasLocale } from 'next-intl'
import { getFormatter, getTranslations } from 'next-intl/server'
import { routing } from '@i18n/routing'
import { monthRange } from '@lib/month'
import { shareImage, size } from '@lib/og'
import { monthlyRanking } from '@lib/queries'

export { size }
export const contentType = 'image/png'
export const alt = 'ŞikayətVar'

export default async function Image({ params }: { params: Promise<{ locale: string, ay: string }> }) {
    const { locale: value, ay } = await params
    const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale
    const range = monthRange(ay)
    if (!range) return new Response(null, { status: 404 })
    const t = await getTranslations({ locale, namespace: 'Ranking' })
    const format = await getFormatter({ locale })
    const best = (await monthlyRanking(range)).slice(0, 3)
    return shareImage({
        top: `${t('title')}, ${format.dateTime(range.from + 15 * 86400000, { month: 'long', year: 'numeric' })}`,
        title: best.length ? best.map((b, i) => `${i + 1}. ${b.name}`).join('\n') : t('empty'),
        bottom: 'ŞikayətVar',
        mood: 0,
    })
}
