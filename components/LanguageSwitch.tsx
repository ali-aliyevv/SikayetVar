'use client'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@i18n/navigation'

const LANGUAGES = [['az', 'Azərbaycanca'], ['en', 'English'], ['ru', 'Русский']] as const

export default function LanguageSwitch({ className = '' }: { className?: string }) {
    const t = useTranslations('Nav')
    const active = useLocale()
    const pathname = usePathname()
    const search = useSearchParams().toString()
    return (
        <div role='group' aria-label={t('language')} className={`segmented ${className}`}>
            {LANGUAGES.map(([locale, name]) => (
                <Link
                    key={locale}
                    href={search ? `${pathname}?${search}` : pathname}
                    locale={locale}
                    hrefLang={locale}
                    lang={locale}
                    scroll={false}
                    title={name}
                    aria-label={name}
                    aria-current={locale === active || undefined}
                    className='min-w-10 h-9 text-[13px] font-semibold uppercase'
                >
                    {locale}
                </Link>
            ))}
        </div>
    )
}
