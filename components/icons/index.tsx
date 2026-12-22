type Icon = { className?: string }

const Line = ({ box = '0 0 24 24', width = 2, className = 'w-5 h-5', children }: Icon & { box?: string, width?: number, children: React.ReactNode }) => (
    <svg viewBox={box} className={className} fill='none' stroke='currentColor' strokeWidth={width} strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>{children}</svg>
)

export const EyeIcon = (p: Icon) => <Line {...p}><path d='M1.5 12C5 6.5 8.3 4.5 12 4.5S19 6.5 22.5 12C19 17.5 15.7 19.5 12 19.5S5 17.5 1.5 12Z' /><circle cx='12' cy='12' r='3.2' /></Line>
export const CommentIcon = (p: Icon) => <Line {...p}><path d='M4.5 3.5H19.5C20.6 3.5 21.5 4.4 21.5 5.5V15.5C21.5 16.6 20.6 17.5 19.5 17.5H8.5L4.2 21.3C3.5 21.9 2.5 21.4 2.5 20.5V5.5C2.5 4.4 3.4 3.5 4.5 3.5Z' /></Line>
export const SearchIcon = (p: Icon) => <Line {...p}><circle cx='10.5' cy='10.5' r='7.5' /><path d='M16 16L21.5 21.5' /></Line>
export const ArrowIcon = (p: Icon) => <Line {...p}><path d='M4 12H20M13 5L20 12L13 19' /></Line>
export const BackIcon = (p: Icon) => <Line {...p}><path d='M20 12H4M11 5L4 12L11 19' /></Line>
export const ShareIcon = (p: Icon) => <Line {...p}><path d='M12 15V3M7 7.5L12 2.5L17 7.5M5 12V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V12' /></Line>
export const CheckIcon = (p: Icon) => <Line {...p}><path d='M4.5 12.5L10 18L20 6.5' /></Line>
export const PenIcon = (p: Icon) => <Line {...p}><path d='M4 20L5 15L16 4C17 3 18.5 3 19.5 4L20 4.5C21 5.5 21 7 20 8L9 19L4 20ZM14 6L18 10' /></Line>
export const PauseIcon = (p: Icon) => <Line {...p}><path d='M8 5V19M16 5V19' /></Line>
export const PlayIcon = (p: Icon) => <Line {...p}><path d='M7 4.5L19 12L7 19.5Z' /></Line>
export const ShieldIcon = (p: Icon) => <Line {...p}><path d='M12 3L20 6V11.5C20 16.5 16.5 19.7 12 21.5C7.5 19.7 4 16.5 4 11.5V6ZM12 8.5V13M12 16.3V16.4' /></Line>
export const HandsIcon = ({ filled, ...p }: Icon & { filled?: boolean }) => <Line {...p}><path fill={filled ? 'currentColor' : 'none'} d='M12 20.5C5 16 2.5 12.5 2.5 8.8C2.5 5.9 4.7 3.8 7.3 3.8C9.3 3.8 11 4.9 12 6.7C13 4.9 14.7 3.8 16.7 3.8C19.3 3.8 21.5 5.9 21.5 8.8C21.5 12.5 19 16 12 20.5Z' /></Line>
export const StarIcon = ({ filled = true, className = 'w-6 h-6' }: Icon & { filled?: boolean }) => (
    <svg viewBox='0 0 24 24' className={className} fill={filled ? 'currentColor' : 'none'} stroke='currentColor' strokeWidth={filled ? 3 : 1.8} strokeLinejoin='round' aria-hidden='true'>
        <path d={filled ? 'M12 4.2L14.2 9.3L19.7 9.8L15.5 13.4L16.8 18.8L12 15.9L7.2 18.8L8.5 13.4L4.3 9.8L9.8 9.3Z' : 'M12 2.8L14.7 9L21.5 9.6L16.3 14L17.9 20.7L12 17.1L6.1 20.7L7.7 14L2.5 9.6L9.3 9Z'} />
    </svg>
)

// Statistika kartlarının ikonları
export const PeopleIcon = (p: Icon) => <Line box='0 0 143 163' width={14} {...p}><circle cx='71.5' cy='44' r='37' /><path d='M7 156V145C7 109.5 36 81 71.5 81S136 109.5 136 145V156' /></Line>
export const LinesIcon = (p: Icon) => <Line box='0 0 131 133' width={14.5} {...p}><path className='drawn' pathLength={1} d='M7.5 7.5H123.5' /><path d='M7.5 47H97M7.5 86.5H123.5M7.5 125.5H97' /></Line>
export const VisitorsIcon = (p: Icon) => (
    <Line box='0 0 167 144' width={11.5} {...p}>
        <path d='M13 91C35 61 55 44 81 44S127 61 148.5 91C127 121 107 138 81 138S35 121 13 91Z' />
        <circle cx='81' cy='91' r='15' />
        <path strokeWidth='8' d='M81 5V24M5 38L20 51M160 39L145 52' />
    </Line>
)
