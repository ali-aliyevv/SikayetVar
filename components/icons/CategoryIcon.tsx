import type { Category } from '@lib/site'

// img/ qovluğundakı kateqoriya şəkillərinin vektor variantı: rəng rejimə uyğunlaşır, hissələr hərəkət edir.
const ICONS: Record<Category, { box: string, art: React.ReactNode }> = {
    bank: {
        box: '0 0 48 48',
        art: <>
            <path className='hop' d='M3 18L24 5L45 18' />
            <path d='M19 16.5H29' />
            <path className='drawn' pathLength={1} d='M10.5 23V35M19.5 23V35M28.5 23V35M37.5 23V35' />
            <path d='M8 41.5H40' />
        </>,
    },
    elektronika: {
        box: '0 0 48 48',
        art: <>
            <rect x='3' y='6' width='42' height='29.5' rx='2.5' />
            <path className='drawn' pathLength={1} d='M10 26L18 18L25 24L37 13' opacity='0' style={{ opacity: 'var(--reveal, 0)' }} />
            <path d='M3 42.5H34M42 42.5H45' />
        </>,
    },
    tibb: {
        box: '0 0 48 50',
        art: <>
            <path d='M21.5 27L20 8.5C20 5.7 21.7 3.5 24 3.5C26.3 3.5 28 5.7 28 8.5L26.5 27' />
            <path className='hop' d='M20 9C17 5.5 11.5 5.5 2.5 12.5C7 17.5 14 19 20.7 17.5M28 9C31 5.5 36.5 5.5 45.5 12.5C41 17.5 34 19 27.3 17.5' />
            <path className='drawn' pathLength={1} d='M18 21.5C11.5 22.5 9.5 27.5 14 30.5M30 21.5C38.5 22.5 40 30.5 31.5 31.5C25.5 32.2 19 31 15.5 33.5C12.3 36 13.3 39 16.5 40.5M34 34.5C36 39 32 40.5 28 41C22 41.5 18.5 42.5 19.3 47.5M29.2 44L28.5 47.5' />
            <path d='M22.3 32.5L22.6 37M25.7 32.5L25.4 37M24 41.5V48' />
        </>,
    },
    catdirilma: {
        box: '0 0 65 48',
        art: <g className='drive'>
            <path d='M2.5 36.5V7H40V36.5H2.5M40 13H53L62.5 28.5V42H59M40 36.5H62.5' />
            <path d='M45.5 19H56L60.5 27H45.5Z' />
            <path d='M2.5 42H9M28 42H41' />
            <path d='M13.5 40.8L18.5 38L23.5 40.8V46L18.5 48.8L13.5 46ZM45 40.8L50 38L55 40.8V46L50 48.8L45 46Z' transform='translate(0 -1.5)' />
        </g>,
    },
    market: {
        box: '0 0 48 48',
        art: <>
            <g className='hop'>
                <path d='M3.5 14L8.5 4H39.5L44.5 14ZM14.5 4L13.7 14M24 4V14M33.5 4L34.3 14' />
                <path d='M3.5 14V15.5C3.5 19 5.7 21 8.5 21C11.3 21 13.7 19 13.7 15.5V14M13.7 15.5C13.7 20 16 22 18.8 22C21.7 22 24 20 24 15.5M24 15.5C24 20 26.3 22 29.2 22C32 22 34.3 20 34.3 15.5M34.3 14V15.5C34.3 19 36.7 21 39.5 21C42.3 21 44.5 19 44.5 15.5V14' />
            </g>
            <path d='M8 21V34M40 21V34M8 43.5V47M40 43.5V47' />
            <rect x='3.5' y='34' width='41' height='9.5' rx='2' />
            <path d='M11.5 34A3 3 0 0 1 17.5 34M17.5 34A3 3 0 0 1 23.5 34M27 34A3 3 0 0 1 33 34M33 34A3 3 0 0 1 39 34M30 31.2A3 3 0 0 1 36 31.2' transform='translate(-1.5 0)' />
        </>,
    },
    yemek: {
        box: '0 0 48 48',
        art: <>
            <path className='drawn' pathLength={1} d='M7 9.5L12 5L16 9L20 5L24 9L28 5L32 9L36 5L41 9.5V38.5L36 43L32 39L28 43L24 39L20 43L16 39L12 43L7 38.5Z' />
            <g className='hop'><ellipse cx='18' cy='20' rx='4' ry='5' /><path d='M18 25V34.5' /></g>
            <path d='M26.5 15.5V20.5C26.5 23.5 28.5 25.5 31 25.5C33.5 25.5 35.5 23.5 35.5 20.5V15.5M31 15.5V34.5' />
        </>,
    },
    'mobil-operator': {
        box: '0 0 48 48',
        art: <>
            <path d='M9 6.5C9 5 10 4 11.5 4H29L39.5 14.5V41.5C39.5 43 38.5 44 37 44H11.5C10 44 9 43 9 41.5Z' />
            <g className='spin'>
                <rect x='14.5' y='22' width='19.5' height='17' rx='2.5' />
                <circle cx='24.25' cy='30.5' r='3.6' />
                <path d='M24.25 22V26.9M24.25 34.1V39M14.5 28.5H21.2M14.5 32.5H21.2M27.3 28.5H34M27.3 32.5H34' />
            </g>
        </>,
    },
    taksi: {
        box: '0 0 72 48',
        art: <g className='drive'>
            <path d='M7 43V13C7 8 10.5 5 15 5H57C61.5 5 65 8 65 13V43M2.5 43.5H69.5' />
            <path className='drawn' pathLength={1} d='M18 15H26M22 15V33M31 33V19C31 16.5 32.5 15 34.5 15C36.5 15 38 16.5 38 19V33M31 25.5H38M43 15L50 33M50 15L43 33M55.5 15V33' />
        </g>,
    },
}

export default function CategoryIcon({ name, className = 'h-9' }: { name: Category, className?: string }) {
    const { box, art } = ICONS[name]
    return (
        <svg viewBox={box} className={`overflow-visible ${className}`} fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            {art}
        </svg>
    )
}
