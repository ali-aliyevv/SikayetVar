'use client'
import { motion, type MotionValue } from 'motion/react'
import { faceOf } from '@lib/mood'

const SPRING = { type: 'spring', stiffness: 260, damping: 17 } as const

type Props = {
    level: number
    label?: string
    className?: string
    color?: string
    ink?: string
    /** Gözlərin baxdığı istiqamət */
    lookX?: MotionValue<number>
    lookY?: MotionValue<number>
} & Pick<React.SVGProps<SVGSVGElement>, 'x' | 'y' | 'width' | 'height'>

// MoodFace-in canlı variantı: əhval dəyişəndə üzün cizgiləri yumşaq keçid edir, gözlər qırpılır.
export default function LiveFace({ level, label, className = '', color, ink = '#2D2D5A', lookX, lookY, ...box }: Props) {
    const face = faceOf(level)
    return (
        <svg viewBox='0 0 100 100' {...box} className={`moodface ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
            <motion.circle cx='50' cy='50' r='50' initial={false} animate={{ fill: color ?? face.color }} transition={{ duration: 0.4 }} />
            <motion.g style={{ x: lookX, y: lookY }}>
                <motion.path d={face.mouth} initial={false} animate={{ d: face.mouth }} transition={SPRING} fill='none' stroke={ink} strokeWidth='4.4' strokeLinecap='round' />
                {[30, 70].map((x, i) => (
                    <g key={x} transform={`translate(${x} 0)`}>
                        <motion.path
                            d='M-11.5 0H11.5' stroke={ink} strokeWidth='5' strokeLinecap='round'
                            initial={false} animate={{ y: face.browY, rotate: i ? -face.brow : face.brow }} transition={SPRING}
                        />
                        <ellipse className='livingeye' cy='41.5' rx='5' ry='7.6' fill={ink} />
                    </g>
                ))}
            </motion.g>
        </svg>
    )
}
