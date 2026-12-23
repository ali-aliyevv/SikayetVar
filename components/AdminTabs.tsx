'use client'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@i18n/navigation'

const TABS = [['overview', '/admin'], ['complaints', '/admin/sikayetler'], ['reports', '/admin/bildirilenler'], ['users', '/admin/istifadeciler'], ['brands', '/admin/markalar'], ['requests', '/admin/muracietler']] as const

export default function AdminTabs({ waiting }: { waiting: { reports: number, requests: number } }) {
    const t = useTranslations('AdminTabs')
    const pathname = usePathname()
    return (
        <nav aria-label={t('label')} className='flex flex-wrap gap-2 mt-7 mb-10'>
            {TABS.map(([key, href]) => {
                const n = key === 'reports' || key === 'requests' ? waiting[key] : 0
                return (
                    <Link key={key} href={href} className='tab' aria-current={pathname === href ? 'page' : undefined}>
                        {t(key)}{n > 0 && <span className='min-w-6 h-6 px-1.5 grid place-items-center rounded-full bg-rose text-white text-sm font-bold tabular-nums'>{n}</span>}
                    </Link>
                )
            })}
        </nav>
    )
}
