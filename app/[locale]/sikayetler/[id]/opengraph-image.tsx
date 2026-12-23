import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { routing } from '@i18n/routing'
import { complaintMood } from '@lib/mood'
import { shareImage, size } from '@lib/og'
import { complaintById } from '@lib/queries'

export { size }
export const contentType = 'image/png'
export const alt = 'ŞikayətVar'

export default async function Image({ params }: { params: Promise<{ locale: string, id: string }> }) {
    const { locale: value, id } = await params
    const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale
    const complaint = /^\d{1,15}$/.test(id) ? await complaintById(Number(id)) : undefined
    if (!complaint || complaint.hidden) return new Response(null, { status: 404 })
    const t = await getTranslations({ locale, namespace: 'Status' })
    return shareImage({ top: complaint.brand, title: complaint.title, bottom: `ŞikayətVar · ${t(complaint.status)}`, mood: complaintMood(complaint) })
}
