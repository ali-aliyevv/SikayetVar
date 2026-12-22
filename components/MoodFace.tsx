import { faceOf } from '@lib/mood'

// Əhvalı göstərən üz: ana səhifədəki əsəbi üzün razıdan qəzəbliyə qədər olan halları.
export default function MoodFace({ level, label, className = 'w-6' }: { level: number, label?: string, className?: string }) {
    const { color, mouth, brow, browY } = faceOf(level)
    return (
        <svg viewBox='0 0 100 100' className={`moodface ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
            <circle cx='50' cy='50' r='50' fill={color} />
            <g fill='none' stroke='#2D2D5A' strokeLinecap='round'>
                <path d={mouth} strokeWidth='4.4' />
                <path d='M-11.5 0H11.5' strokeWidth='5' transform={`translate(30 ${browY}) rotate(${brow})`} />
                <path d='M-11.5 0H11.5' strokeWidth='5' transform={`translate(70 ${browY}) rotate(${-brow})`} />
            </g>
            <g fill='#2D2D5A'>
                <ellipse cx='30' cy='41.5' rx='5' ry='7.6' />
                <ellipse cx='70' cy='41.5' rx='5' ry='7.6' />
            </g>
        </svg>
    )
}
