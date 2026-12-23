'use client'
import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatNumber } from '@lib/site'

// Ayın adını server verir: Chrome-da Azərbaycan dilinin ay adları yoxdur ("M01" yazır).
export type MonthPoint = { month: string, short: string, long: string, written: number, resolved: number }

/** Şkalanın yuvarlaq yuxarı həddi: 1, 2, 5, 10, 20, 50… */
function niceMax(value: number) {
    if (value <= 4) return 4
    const power = 10 ** Math.floor(Math.log10(value))
    return [1, 2, 4, 5, 10].map((n) => n * power).find((n) => n >= value && n % 2 === 0) ?? value
}

/** Aylar üzrə yazılan və həll olunan şikayətlər. */
export default function MonthChart({ data }: { data: MonthPoint[] }) {
    const t = useTranslations('Chart')
    const locale = useLocale()
    const [active, setActive] = useState<number | null>(null)
    const max = niceMax(Math.max(...data.flatMap((d) => [d.written, d.resolved])))
    const series = [['written', 'bg-series1'], ['resolved', 'bg-series2']] as const
    const point = active === null ? undefined : data[active]
    return (
        <figure>
            <div className='flex flex-wrap gap-x-6 gap-y-1 text-sm'>
                {series.map(([key, color]) => <span key={key} className='flex items-center gap-2'><i className={`w-3 h-3 rounded-[4px] ${color}`} />{t(key)}</span>)}
            </div>
            <div className='relative mt-6 pl-9' onPointerLeave={() => setActive(null)}>
                {[max, max / 2, 0].map((n, i) => (
                    <div key={n} className='absolute inset-x-0 flex items-center gap-2 text-xs text-muted tabular-nums -translate-y-1/2' style={{ top: i * 90 }}>
                        <span className='w-7 text-right'>{formatNumber(n, locale)}</span><span className='flex-1 h-px bg-line' />
                    </div>
                ))}
                <div className='relative flex'>
                    {data.map((d, i) => (
                        <button
                            key={d.month} type='button' className='chartcolumn' data-active={active === i}
                            aria-label={`${d.long}: ${t('written')} ${d.written}, ${t('resolved')} ${d.resolved}`}
                            onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}
                        >
                            <span className='flex items-end justify-center gap-[2px] h-[180px]'>
                                {series.map(([key, color]) => (
                                    <span key={key} className={`chartbar ${color}`} style={{ height: `${d[key] / max * 100}%`, animationDelay: `${i * 25}ms` }} />
                                ))}
                            </span>
                            <span className={`block mt-2 text-xs text-muted ${data.length > 6 && i % 2 === 0 ? 'max-sm:invisible' : ''}`}>{d.short}</span>
                        </button>
                    ))}
                    {point && (
                        <div className='charttip' style={{ left: `clamp(80px, ${(active! + 0.5) / data.length * 100}%, calc(100% - 80px))` }}>
                            <p className='text-muted'>{point.long}</p>
                            {series.map(([key, color]) => (
                                <p key={key} className='flex items-center gap-2 mt-1'><i className={`w-2.5 h-2.5 rounded-[3px] ${color}`} /><b className='tabular-nums'>{formatNumber(point[key], locale)}</b> {t(key)}</p>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <details className='mt-4 text-sm'>
                <summary className='text-muted underline underline-offset-4 py-2 w-fit'>{t('table')}</summary>
                <table className='datatable mt-2'>
                    <thead><tr><th>{t('month')}</th><th>{t('written')}</th><th>{t('resolved')}</th></tr></thead>
                    <tbody>{data.map((d) => <tr key={d.month}><td>{d.long}</td><td>{d.written}</td><td>{d.resolved}</td></tr>)}</tbody>
                </table>
            </details>
        </figure>
    )
}
