'use client'
import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { BellIcon } from '@components/icons'
import { Link, usePathname } from '@i18n/navigation'
import { counted } from '@lib/site'

/** Oxunmamış bildirişlərin sayı. Səhifə açıq olanda dəqiqədə bir yenilənir. */
export default function NotificationBell({ unread: initial }: { unread: number }) {
    const t = useTranslations('Nav')
    const locale = useLocale()
    const pathname = usePathname()
    const [unread, setUnread] = useState(initial)
    const [known, setKnown] = useState(initial)
    if (known !== initial) {
        setKnown(initial)
        setUnread(initial)
    }
    useEffect(() => {
        const timer = setInterval(async () => {
            if (document.hidden) return
            const reply = await fetch('/api/notifications').then((r) => r.json()).catch(() => null)
            if (reply) setUnread(reply.unread)
        }, 60000)
        return () => clearInterval(timer)
    }, [])
    const shown = pathname === '/bildirisler' ? 0 : unread
    return (
        <Link href='/bildirisler' className='iconbutton relative' aria-label={shown ? t('unread', counted(shown, locale)) : t('notifications')}>
            <BellIcon className={`w-6 h-6 ${shown ? 'ringing' : ''}`} />
            {shown > 0 && <span key={shown} className='absolute right-0.5 top-0.5 min-w-5 h-5 px-1 grid place-items-center rounded-full bg-rose text-white text-xs font-bold leading-none animate-pop'>{shown > 9 ? '9+' : shown}</span>}
        </Link>
    )
}
