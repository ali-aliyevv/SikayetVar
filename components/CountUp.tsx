'use client'
import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { useLocale } from 'next-intl'
import { formatNumber } from '@lib/site'

// Rəqəm ekrana girəndə sıfırdan özünə qədər sayılır. Serverdən həmişə əsl rəqəm gəlir.
export default function CountUp({ value }: { value: number }) {
    const ref = useRef<HTMLSpanElement>(null)
    const locale = useLocale()
    const visible = useInView(ref, { once: true })
    const still = useReducedMotion()
    useEffect(() => {
        const node = ref.current // səhifədən çıxanda ref artıq boş olur
        if (!node || !visible || still) return
        const counter = animate(0, value, {
            duration: 1.4,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (n) => { node.textContent = formatNumber(Math.round(n), locale) },
        })
        return () => counter.complete()
    }, [visible, still, value, locale])
    return <span ref={ref}>{formatNumber(value, locale)}</span>
}
