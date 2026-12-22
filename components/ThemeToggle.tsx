'use client'
import { useTranslations } from 'next-intl'

function toggleTheme(button: HTMLElement) {
    const root = document.documentElement
    const isDark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
    const theme = isDark ? 'light' : 'dark'
    const apply = () => {
        root.dataset.theme = theme
        document.cookie = `sv_theme=${theme}; path=/; max-age=31536000; samesite=lax`
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()

    // Yeni rejim düymənin içindən dairə kimi açılıb bütün ekranı tutur.
    const box = button.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.dataset.themeSwitch = ''
    const transition = document.startViewTransition(apply)
    transition.ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => { })
    transition.finished.finally(() => { delete root.dataset.themeSwitch })
}

export default function ThemeToggle() {
    const t = useTranslations('Nav')
    return (
        <button type='button' className='iconbutton' aria-label={t('theme')} title={t('theme')} onClick={(e) => toggleTheme(e.currentTarget)}>
            <svg viewBox='0 0 24 24' className='themeicon w-[22px] h-[22px]' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                <g className='sun'>
                    <circle cx='12' cy='12' r='4.2' />
                    <path d='M12 2V4M12 20V22M2 12H4M20 12H22M4.9 4.9L6.3 6.3M17.7 17.7L19.1 19.1M19.1 4.9L17.7 6.3M6.3 17.7L4.9 19.1' />
                </g>
                <path className='moon' d='M20.5 14.2A8.7 8.7 0 1 1 9.8 3.5A7 7 0 0 0 20.5 14.2Z' />
            </svg>
        </button>
    )
}
