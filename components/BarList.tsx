import { useLocale } from 'next-intl'
import { Link } from '@i18n/navigation'
import { formatNumber } from '@lib/site'

/** Ad, zolaq və say. Rəqəm həmişə yazıldığı üçün ayrıca cədvəl lazım deyil. */
export default function BarList({ items }: { items: { name: string, value: number, href?: string }[] }) {
    const locale = useLocale()
    const max = Math.max(1, ...items.map((i) => i.value))
    return (
        <ul className='grid gap-3.5'>
            {items.map((i) => (
                <li key={i.name}>
                    <span className='flex justify-between gap-4'>
                        {i.href ? <Link href={i.href} className='hover:underline underline-offset-4'>{i.name}</Link> : <span>{i.name}</span>}
                        <span className='tabular-nums font-semibold'>{formatNumber(i.value, locale)}</span>
                    </span>
                    <span className='block h-2 mt-1.5' aria-hidden='true'><span className='meter block h-full rounded-r-[4px] bg-series1' style={{ width: `${i.value / max * 100}%` }} /></span>
                </li>
            ))}
        </ul>
    )
}
