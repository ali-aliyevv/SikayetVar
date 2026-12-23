import type { Metadata, Viewport } from 'next'
import { Onest } from 'next/font/google'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import '@styles/globals.css'
import Navbar from '@components/MainPage/Navbar'
import Footer from '@components/MainPage/Footer'
import VisitPing from '@components/VisitPing'
import { routing } from '@i18n/routing'
import { SITE_URL } from '@lib/site'

const onest = Onest({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-onest', display: 'swap' })

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params
    if (!hasLocale(routing.locales, locale)) return {}
    const t = await getTranslations({ locale, namespace: 'Meta' })
    return {
        metadataBase: new URL(SITE_URL),
        title: { default: 'ŞikayətVar', template: '%s | ŞikayətVar' },
        description: t('description'),
        openGraph: { siteName: 'ŞikayətVar', type: 'website', locale },
    }
}

export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#ffffff' },
        { media: '(prefers-color-scheme: dark)', color: '#131118' },
    ],
}

export default async function RootLayout({ children, params }: Props & { children: React.ReactNode }) {
    const { locale } = await params
    if (!hasLocale(routing.locales, locale)) notFound()

    // Seçim yoxdursa rejimi cihaz müəyyən edir (styles/globals.css, light-dark).
    const theme = (await cookies()).get('sv_theme')?.value
    const t = await getTranslations('Nav')
    // Yalnız serverdə işlənən mətnlər brauzerə göndərilmir.
    const { Meta, About, Admin, Profile, Brands, List, Footer: _, Account, Notices, Mail, Terms, Privacy, Ranking, Business, Dashboard, ...messages } = await getMessages()

    return (
        <html lang={locale} className={onest.variable} data-theme={theme === 'dark' || theme === 'light' ? theme : undefined}>
            <body className='min-h-screen flex flex-col'>
                <NextIntlClientProvider messages={messages}>
                    <a href='#content' className='pinkbutton sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:top-3 focus:left-3 focus:px-5 focus:py-2'>{t('skip')}</a>
                    <Navbar />
                    <main id='content' className='flex-1'>{children}</main>
                    <Footer />
                    <VisitPing />
                </NextIntlClientProvider>
            </body>
        </html>
    )
}
