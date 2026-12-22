'use client'
import { useEffect, useRef } from 'react'
import { useSpring } from 'motion/react'
import LiveFace from '@components/LiveFace'

// Gözləri kursoru izləyən böyük üz.
export default function PointerFace({ level, className = '' }: { level: number, className?: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const x = useSpring(0, { stiffness: 120, damping: 14 })
    const y = useSpring(0, { stiffness: 120, damping: 14 })
    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const follow = (e: PointerEvent) => {
            const box = ref.current?.getBoundingClientRect()
            if (!box) return
            const dx = e.clientX - box.left - box.width / 2
            const dy = e.clientY - box.top - box.height / 2
            const far = Math.hypot(dx, dy) || 1
            const pull = Math.min(1, far / 260)
            x.set(dx / far * pull * 11)
            y.set(dy / far * pull * 9)
        }
        window.addEventListener('pointermove', follow)
        return () => window.removeEventListener('pointermove', follow)
    }, [x, y])
    return <div ref={ref} className={`animate-pop ${className}`}><LiveFace level={level} lookX={x} lookY={y} /></div>
}
