'use client'
import { useEffect, useId, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import MoodFace from '@components/MoodFace'
import { SearchIcon } from '@components/icons'
import { Link, useRouter } from '@i18n/navigation'
import { complaintMood } from '@lib/mood'
import type { Suggestions } from '@lib/queries'
import { formatNumber, initial } from '@lib/site'

// Axtarış sahəsi: yazdıqca marka və şikayətlər təklif olunur, ox düymələri ilə də seçmək olur.
export default function SearchBox({ defaultValue = '', className = '' }: { defaultValue?: string, className?: string }) {
    const t = useTranslations('Search')
    const locale = useLocale()
    const router = useRouter()
    const id = useId()
    const [query, setQuery] = useState(defaultValue)
    const [open, setOpen] = useState(false)
    const [found, setFound] = useState<Suggestions | null>(null)
    const [active, setActive] = useState(-1)

    const q = query.trim()
    const shown = open && q.length > 1 && found !== null
    const links = [
        ...(found?.brands.map((b) => `/markalar/${b.slug}`) ?? []),
        ...(found?.complaints.map((c) => `/sikayetler/${c.id}`) ?? []),
    ]

    useEffect(() => {
        if (!open || q.length < 2) return
        const request = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: request.signal })
                setFound(await response.json())
                setActive(-1)
            } catch { }
        }, 150)
        return () => { clearTimeout(timer); request.abort() }
    }, [q, open])

    function onKeyDown(e: React.KeyboardEvent) {
        if (e.key === 'Escape') setOpen(false)
        if (!shown || !links.length) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const step = e.key === 'ArrowDown' ? 1 : -1
            setActive((i) => i < 0 && step < 0 ? links.length - 1 : (i + step + links.length) % links.length)
        }
        if (e.key === 'Enter' && active >= 0) {
            e.preventDefault()
            setOpen(false)
            router.push(links[active])
        }
    }

    const option = (i: number, children: React.ReactNode) => (
        <Link
            key={links[i]}
            id={`${id}-${i}`}
            href={links[i]}
            role='option'
            aria-selected={active === i}
            tabIndex={-1}
            onClick={() => setOpen(false)}
            onPointerMove={() => setActive(i)}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2 min-h-12 ${active === i ? 'bg-violent' : ''}`}
        >
            {children}
        </Link>
    )

    return (
        <div
            className={`relative ${className}`}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        >
            <input
                type='search'
                name='q'
                value={query}
                onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
                role='combobox'
                aria-label={t('label')}
                aria-expanded={shown}
                aria-controls={`${id}-list`}
                aria-autocomplete='list'
                aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
                autoComplete='off'
                maxLength={100}
                className='searchinput !pr-14'
                placeholder={t('placeholder')}
            />
            <button aria-label={t('submit')} className='absolute right-1 top-1/2 -translate-y-1/2 grid place-items-center w-11 h-11 rounded-full text-ink transition-colors hover:text-rosetext'>
                <SearchIcon />
            </button>

            <div
                id={`${id}-list`}
                role='listbox'
                aria-label={t('label')}
                hidden={!shown}
                onPointerDown={(e) => e.preventDefault()}
                className='suggestions absolute z-30 top-full inset-x-0 mt-2 p-2 rounded-3xl bg-canvas text-ink text-left border border-line shadow-[0_24px_60px_-20px_rgb(20_10_40/0.45)]'
            >
                {shown && <>
                    {links.length === 0 && <p className='px-3 py-3 text-muted'>{t('none')}</p>}
                    {found.brands.length > 0 && <p className='px-3 pt-2 pb-1 text-sm text-muted'>{t('brands')}</p>}
                    {found.brands.map((b, i) => option(i, <>
                        <span className='profilephoto !w-8 !h-8 !text-sm' aria-hidden='true'>{initial(b.name)}</span>
                        <span className='min-w-0 truncate font-semibold'>{b.name}</span>
                        <span className='ml-auto text-sm text-muted'>{formatNumber(b.total, locale)}</span>
                    </>))}
                    {found.complaints.length > 0 && <p className='px-3 pt-2 pb-1 text-sm text-muted'>{t('complaints')}</p>}
                    {found.complaints.map((c, i) => option(found.brands.length + i, <>
                        <MoodFace level={complaintMood(c)} className='w-8' />
                        <span className='min-w-0'>
                            <span className='block truncate'>{c.title}</span>
                            <span className='block truncate text-sm text-muted'>{c.brand}</span>
                        </span>
                    </>))}
                </>}
            </div>
        </div>
    )
}
