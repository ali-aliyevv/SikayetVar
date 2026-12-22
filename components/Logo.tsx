import logo from '@img/NavLogo.png'

// Loqo maska kimi işlənir: rəngini mətndən götürür, gecə rejimində ağ olur.
export default function Logo({ className = '' }: { className?: string }) {
    return <span className={`logo ${className}`} style={{ '--logo': `url(${logo.src})` } as React.CSSProperties} aria-hidden='true' />
}
