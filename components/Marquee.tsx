'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { PauseIcon, PlayIcon } from '@components/icons'

export default function Marquee({ children }: { children: React.ReactNode }) {
    const t = useTranslations('Home')
    const [paused, setPaused] = useState(false)
    return (
        <div data-paused={paused}>
            {children}
            <div className='container-page flex justify-center mt-2 motion-reduce:hidden'>
                <button type='button' className='iconbutton text-muted' aria-label={paused ? t('play') : t('pause')} title={paused ? t('play') : t('pause')} onClick={() => setPaused(!paused)}>
                    {paused ? <PlayIcon /> : <PauseIcon />}
                </button>
            </div>
        </div>
    )
}
