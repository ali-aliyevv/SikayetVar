import { useTranslations } from 'next-intl'
import type { Status } from '@lib/site'

const COLORS: Record<Status, string> = {
    open: 'bg-raised text-muted border-line',
    answered: 'bg-violent text-iristext border-transparent',
    resolved: 'bg-goodbg text-good border-transparent',
}

export default function StatusBadge({ status }: { status: Status }) {
    const t = useTranslations('Status')
    return <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[13px] leading-none font-medium whitespace-nowrap ${COLORS[status]}`}>{t(status)}</span>
}
