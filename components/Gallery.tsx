'use client'
import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowIcon, BackIcon, CloseIcon } from '@components/icons'
import type { Picture } from '@lib/queries'

/** Şikayətin şəkilləri: kiçik görünüş, kliklə böyüyür. Klaviaturada sol və sağ ox da işləyir. */
export default function Gallery({ images }: { images: Picture[] }) {
    const t = useTranslations('Images')
    const dialog = useRef<HTMLDialogElement>(null)
    const [at, setAt] = useState(0)
    const move = (step: number) => setAt((now) => (now + step + images.length) % images.length)
    const current = images[at]
    return (
        <>
            <ul className='flex flex-wrap gap-3 mt-7'>
                {images.map((p, i) => (
                    <li key={p.id}>
                        <button type='button' className='galleryitem' aria-label={t('open', { n: i + 1 })} onClick={() => { setAt(i); dialog.current!.showModal() }}>
                            <img src={`/api/image/${p.id}`} alt='' width={p.width} height={p.height} loading='lazy' className='w-full h-full object-cover' />
                        </button>
                    </li>
                ))}
            </ul>
            <dialog
                ref={dialog} className='dialog !w-fit !max-w-[calc(100vw-32px)] !p-3' aria-label={t('label')} closedby='any'
                onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1) }}
            >
                <img src={`/api/image/${current.id}`} alt={t('picture', { n: at + 1 })} width={current.width} height={current.height} className='w-auto h-auto max-w-full max-h-[calc(100svh-150px)] mx-auto rounded-2xl' />
                <div className='flex items-center justify-center gap-2 mt-2'>
                    {images.length > 1 && <button type='button' className='iconbutton' aria-label={t('previous')} onClick={() => move(-1)}><BackIcon /></button>}
                    {images.length > 1 && <span className='tabular-nums' role='status'>{at + 1} / {images.length}</span>}
                    {images.length > 1 && <button type='button' className='iconbutton' aria-label={t('next')} onClick={() => move(1)}><ArrowIcon /></button>}
                    <button type='button' className='iconbutton' aria-label={t('close')} onClick={() => dialog.current!.close()}><CloseIcon /></button>
                </div>
            </dialog>
        </>
    )
}
