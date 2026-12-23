'use client'
import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@i18n/navigation'
import { MAP_BOX, MAP_PATH, regionById, type RegionId } from '@lib/regions'
import { counted } from '@lib/site'

export type RegionPoint = { id: RegionId, total: number, top: string, href: string }

const [, , WIDTH, HEIGHT] = MAP_BOX.split(' ').map(Number)

/** Dairənin sahəsi şikayətlərin sayı ilə düz mütənasibdir. Eyni məlumat yandakı siyahıda da var. */
export default function RegionMap({ points }: { points: RegionPoint[] }) {
    const t = useTranslations('Map')
    const locale = useLocale()
    const router = useRouter()
    const [active, setActive] = useState<RegionId | null>(null)
    const max = Math.max(1, ...points.map((p) => p.total))
    const point = points.find((p) => p.id === active)
    const place = regionById(active)
    return (
        <div className='relative' onPointerLeave={() => setActive(null)}>
            <svg viewBox={MAP_BOX} className='w-full h-auto overflow-visible' aria-hidden='true'>
                <path d={MAP_PATH} className='mapland' />
                {/* Böyük dairələr altda qalır ki, kiçiklərə çatmaq olsun. */}
                {[...points].sort((a, b) => b.total - a.total).map((p, i) => {
                    const at = regionById(p.id)!
                    const r = 13 + 47 * Math.sqrt(p.total / max)
                    return (
                        <g key={p.id} className='mapbubble' data-active={active === p.id} style={{ animationDelay: `${150 + i * 40}ms` }}
                            onPointerEnter={() => setActive(p.id)} onClick={() => active === p.id ? router.push(p.href) : setActive(p.id)}>
                            <circle cx={at.x} cy={at.y} r={Math.max(r, 30)} fill='transparent' stroke='none' />
                            <circle cx={at.x} cy={at.y} r={r} />
                        </g>
                    )
                })}
            </svg>
            {point && place && (
                <div className='charttip' style={{ left: `clamp(90px, ${place.x / WIDTH * 100}%, calc(100% - 90px))`, top: `${place.y / HEIGHT * 100}%`, bottom: 'auto', translate: '-50% calc(-100% - 16px)' }}>
                    <p className='font-semibold text-base'>{place[locale]}</p>
                    <p>{t('count', counted(point.total, locale))}</p>
                    <p className='text-muted'>{t('mostly', { category: point.top })}</p>
                </div>
            )}
        </div>
    )
}
