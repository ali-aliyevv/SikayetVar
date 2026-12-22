'use client'
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { useTranslations } from 'next-intl'
import LiveFace from '@components/LiveFace'
import { PATHS, PETALS, STARS } from './heroPaths'

const NAVY = '#2D305D'
const LAVENDER = '#9095F9'
const FOLD = '#7A80E6'
const SKIN = '#FFBF99'
const BLUSH = '#FE5E7C'

const SHOUT = 'M238.2 312.5C237.8 305 244 300.3 252.5 300C259.5 299.8 264.6 303 264.4 308.5C264.3 311.3 262.8 311.6 260.5 311C253.5 309.3 248.5 310.5 245 314.2C242 317.2 238.4 316.5 238.2 312.5Z'
const SMILE = 'M236.5 303.5C243 304.5 250 303.3 255 301.5C259.5 300 262.5 298 265 295.5C266.5 297 266.4 299.5 265.6 302C263 311.5 255 316.5 247.5 314.5C241.5 313 237 308.5 236.5 303.5Z'

const Line = ({ d, color, width }: { d: string, color: string, width: number }) =>
    <path d={d} fill='none' stroke={color} strokeWidth={width} strokeLinecap='round' strokeLinejoin='round' />

const Enter = ({ i, children }: { i: number, children: React.ReactNode }) =>
    <g className='enter' style={{ '--i': i } as React.CSSProperties}>{children}</g>

// Laylar kursoru fərqli məsafədə izləyir, səhnə dərinlik qazanır.
function Layer({ x, y, depth, children }: { x: MotionValue<number>, y: MotionValue<number>, depth: number, children: React.ReactNode }) {
    const dx = useTransform(x, (v) => v * depth)
    const dy = useTransform(y, (v) => v * depth)
    return <motion.g style={{ x: dx, y: dy }}>{children}</motion.g>
}

// Ana səhifənin illüstrasiyası, canlı halda: əsəbi müştərinin problemi bir azdan həll olunur, şəklə klikləyəndə əhval dəyişir.
export default function HeroScene({ className = '' }: { className?: string }) {
    const t = useTranslations('Home')
    const ref = useRef<HTMLButtonElement>(null)
    const visible = useInView(ref)
    const still = useReducedMotion()
    const [happy, setHappy] = useState(false)
    const [clicked, setClicked] = useState(false)
    const x = useSpring(0, { stiffness: 70, damping: 16 })
    const y = useSpring(0, { stiffness: 70, damping: 16 })
    const lookX = useTransform(x, (v) => v * 5)
    const lookY = useTransform(y, (v) => v * 4)

    useEffect(() => {
        if (still || clicked) return
        const timer = setTimeout(() => setHappy(true), 2800)
        return () => clearTimeout(timer)
    }, [still, clicked])

    useEffect(() => {
        if (still || !visible || !window.matchMedia('(hover: hover)').matches) return
        const follow = (e: PointerEvent) => {
            const box = ref.current?.getBoundingClientRect()
            if (!box) return
            x.set(Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / box.width)))
            y.set(Math.max(-1, Math.min(1, (e.clientY - box.top - box.height / 2) / box.height)))
        }
        window.addEventListener('pointermove', follow)
        return () => window.removeEventListener('pointermove', follow)
    }, [still, visible, x, y])

    const spring = { type: 'spring', stiffness: 220, damping: 18 } as const

    return (
        <button
            ref={ref}
            type='button'
            className={`scene block rounded-3xl ${className}`}
            data-happy={happy}
            data-visible={visible}
            aria-label={t('scene')}
            aria-pressed={happy}
            onClick={() => { setClicked(true); setHappy(!happy) }}
        >
            <svg viewBox='0 0 854 716' className='w-full h-auto overflow-visible' aria-hidden='true'>
                <defs>
                    <clipPath id='sceneavatar'><circle cx='569' cy='115.5' r='23' /></clipPath>
                    <linearGradient id='scenescreen' x1='0' y1='0' x2='1' y2='1'>
                        <stop offset='.55' stopColor='#fff' /><stop offset='1' stopColor='#EDEDF4' />
                    </linearGradient>
                </defs>

                <Layer x={x} y={y} depth={-7}>
                    <Enter i={0}>
                        <g transform='translate(427 352) scale(1.024 1.03) translate(-427 -352)'>
                            <path className='orbitline' d={PATHS.blob} fill='none' stroke='#D3D8F8' strokeWidth='2.4' pathLength='100' strokeDasharray='22 13 22 43' strokeDashoffset='4' strokeLinecap='round' />
                        </g>
                        <path d={PATHS.blob} fill='#D3D8F8' />
                    </Enter>
                    <Enter i={4}>{PETALS.map((d) => <path key={d} className='petal' d={d} />)}</Enter>
                </Layer>

                <Layer x={x} y={y} depth={9}>
                    <Enter i={3}>
                        <path d='M490 73H793C800 73 805 78 805 85V285.5C805 292.5 800 297.5 793 297.5H533C530.5 297.5 528.5 298.4 527 300L483 351.5C481 354 478.5 353 478.5 350V84.5C478.5 78 483 73 490 73Z' fill={BLUSH} />
                        <circle cx='569' cy='115.5' r='23' fill='#D3D8F8' />
                        <g clipPath='url(#sceneavatar)' fill='#858AED'>
                            <circle cx='569' cy='111' r='12.5' />
                            <path d='M563 120H575V128C580 129.5 585 133 588 141H550C553 133 558 129.5 563 128Z' />
                        </g>
                        <Line d='M606 123H762.5M551.5 147H763.5M551.5 173H763.5M551.5 199H764.5' color='#fff' width={4.4} />
                        <rect x='488.5' y='217.5' width='307.5' height='62' rx='31' fill='#fff' />
                        <g strokeWidth='8' strokeLinejoin='round'>
                            {STARS.map((d, i) => <path key={d} className='star' d={d} style={{ '--i': i } as React.CSSProperties} />)}
                        </g>
                    </Enter>
                </Layer>

                <Layer x={x} y={y} depth={15}>
                    <Enter i={5}>
                        <g className='thumb'>
                            <path d={PATHS.thumb} fill={LAVENDER} />
                            <Line d='M327 113.6C338 117 351 117.6 363 117M329 157C340 160 352 160.4 363 159.7' color={FOLD} width={2.4} />
                            <path d='M463.5 87C463.5 82.5 466 80.3 470 79.3C481 76.6 496 76.6 506 79.3C510.5 80.3 513 82.5 513 87V202.5C513 207 510.5 209 506 210C496 212.4 481 212.4 470 210C466 209 463.5 207 463.5 202.5Z' fill={NAVY} />
                            <Line d='M493.5 92V138M503.5 92V196' color='#6F73C4' width={4} />
                        </g>
                    </Enter>
                </Layer>

                <Layer x={x} y={y} depth={3}>
                    <Enter i={1}>
                        <rect x='56.3' y='635.8' width='740.5' height='29.6' rx='9' fill='#211D3F' />
                        <path d={PATHS.sweater} fill={LAVENDER} />
                        <Line d='M170 506C163 516 163 537 175 547.5C186 556.5 205 558.5 237.5 563.8C262 568 277 580 281 599M325 447.5C337 470 348 500 358 535M369 590C373 604 375 620 376 634' color={FOLD} width={2.2} />
                        <path d={PATHS.neck} fill={SKIN} />
                        <Line d='M196 379.5C203 395 222 416 247 417C262 417 270 403 270 385C270 380 269 376 267.5 372' color={FOLD} width={1.6} />

                        <g className='head'>
                            <path d={PATHS.cupRight} fill='#302F5B' />
                            <path d='M212 340H258V360C258 364.5 254 365.8 247 365.4C233 364.6 221 360 212 350Z' fill='#FE9F73' />
                            <path d={PATHS.hair} fill='#FFB621' />
                            <path d={PATHS.hairShade} fill='#FE9906' />
                            <path d={PATHS.face} fill={SKIN} />
                            <Line d='M167 238C200 236.5 245 222 265.5 189' color='#F3A11B' width={1.4} />
                            <path d={PATHS.band} fill='#0B0918' />
                            <ellipse cx='161.5' cy='304.1' rx='41' ry='31.6' transform='rotate(67.7 161.5 304.1)' fill='#0B0918' />
                            <ellipse cx='158.8' cy='306.6' rx='38.8' ry='28' transform='rotate(66.2 158.8 306.6)' fill='#302F5B' />
                            <Line d='M181 339.5C183.5 345 186.5 352.2 191.5 352.2C196 352 215 342.5 238.5 332' color='#0B0918' width={1.7} />
                            <path className='brow brow-left' d={PATHS.browL} fill='#FEB61F' />
                            <path className='brow brow-right' d={PATHS.browR} fill='#FEB61F' />
                            <motion.g style={{ x: useTransform(x, (v) => v * 2.6), y: useTransform(y, (v) => v * 2) }} fill='#302F5B'>
                                <g transform='rotate(-11 220.4 281.4)'><ellipse className='eye' cx='220.4' cy='281.4' rx='3.4' ry='7.7' /></g>
                                <g transform='rotate(-11 279.2 265.7)'><ellipse className='eye' cx='279.2' cy='265.7' rx='3.2' ry='7.6' /></g>
                            </motion.g>
                            <Line d='M255.5 258C254.5 266 255 271.5 257.5 273.5C261 271 267.5 271.5 270 276C272.5 281.5 269.5 290 261 290' color='#F4A883' width={1.3} />
                            <motion.path d={SHOUT} fill='#fff' initial={false} animate={{ d: happy ? SMILE : SHOUT }} transition={spring} />
                            <ellipse cx='250' cy='327.6' rx='11.9' ry='7.2' transform='rotate(-17 250 327.6)' fill='#302F5B' />
                        </g>

                        <path d='M412.7 362.7H424L352 587.7H341.7Z' fill='#E6E8E6' />
                        <path d='M420.7 362.7H722.3L649 588.5H348.3Z' fill='url(#scenescreen)' />
                        <path d='M505 456.7H593.3C597.5 478 599.3 500 597.7 522C595.3 556 583 598 560 636C555.5 643.5 551 649 543 649H400.5C399 649 397.7 648 397.7 646V634.5C397.7 632.6 399 631.7 400.5 631.7H432C467 631.7 486 616 495.5 585C507 547 516 505 505 456.7Z' fill='#E5E5E5' />
                        <path d='M505 456.7H511.5C522 505 514 548 502 586C491 620 474 638 452 649H400.5C399 649 397.7 648 397.7 646V634.5C397.7 632.6 399 631.7 400.5 631.7H432C467 631.7 486 616 495.5 585C507 547 516 505 505 456.7Z' fill='#D7D7D7' />
                        <ellipse cx='551.5' cy='551' rx='15.3' ry='21.8' transform='rotate(8 551.5 551)' fill='#fff' />

                        <g className='hand'>
                            <path d={PATHS.mouse} fill='#fff' />
                            <Line d='M350 621C358 625 365 634 366.5 646' color='#DFE0E6' width={1.2} />
                            <path d={PATHS.hand} fill='#FDBE9D' />
                            <Line d='M306 609C318 612 330 617 338 624M300 623C310 625 318 630 324 636' color='#EFA27C' width={1.2} />
                        </g>
                    </Enter>
                </Layer>

                <Layer x={x} y={y} depth={24}>
                    <Enter i={6}><g className='bob'>
                        <LiveFace x={334.5} y={278.5} width={85} height={85} level={happy ? 0 : 5} lookX={lookX} lookY={lookY} />
                    </g></Enter>
                    <Enter i={7}><g className='bob' style={{ animationDelay: '-2.2s' }}>
                        <LiveFace x={54.3} y={353.7} width={60.6} height={60.6} level={happy ? 0 : 5} color='#2F2D5B' ink={LAVENDER} lookX={lookX} lookY={lookY} />
                    </g></Enter>
                </Layer>
            </svg>
        </button>
    )
}
