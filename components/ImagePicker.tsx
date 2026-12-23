'use client'
import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { CloseIcon, ImageIcon } from '@components/icons'
import { MAX_IMAGES } from '@lib/site'

const SIDE = 1600

/** Şəkli brauzerdə kiçildir ki, tez yüklənsin. Aça bilmədiyi formatı olduğu kimi göndərir. */
async function shrink(file: File): Promise<File> {
    try {
        const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
        const scale = Math.min(1, SIDE / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
        image.close()
        const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85))
        return blob ? new File([blob], 'sekil.webp', { type: blob.type }) : file
    } catch {
        return file
    }
}

type Picked = { file: File, url: string }

export default function ImagePicker() {
    const t = useTranslations('Images')
    const [picked, setPicked] = useState<Picked[]>([])
    const [problem, setProblem] = useState(false)
    const [busy, setBusy] = useState(false)
    const input = useRef<HTMLInputElement>(null)
    const urls = useRef<string[]>([])
    useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

    // Forma məhz bu gizli sahədəki faylları göndərir.
    function show(next: Picked[]) {
        const transfer = new DataTransfer()
        for (const p of next) transfer.items.add(p.file)
        input.current!.files = transfer.files
        setPicked(next)
    }

    async function add(list: FileList | null) {
        const files = [...list ?? []].slice(0, MAX_IMAGES - picked.length)
        if (!files.length) return
        setBusy(true)
        const small = await Promise.all(files.map(shrink))
        const fits = small.filter((f) => f.size < 2_000_000)
        setProblem(fits.length < small.length)
        const next = fits.map((file) => ({ file, url: URL.createObjectURL(file) }))
        urls.current.push(...next.map((p) => p.url))
        show([...picked, ...next])
        setBusy(false)
    }

    return (
        <fieldset>
            <legend>{t('label')}</legend>
            <input ref={input} type='file' name='images' multiple hidden tabIndex={-1} aria-hidden='true' />
            <div className='grid grid-cols-3 sm:grid-cols-4 gap-3 mt-2'>
                {picked.map((p, i) => (
                    <div key={p.url} className='relative aspect-square animate-pop'>
                        <img src={p.url} alt={t('picture', { n: i + 1 })} className='w-full h-full object-cover rounded-2xl border border-line' />
                        <button type='button' className='absolute right-1 top-1 grid place-items-center w-9 h-9 rounded-full bg-canvas border border-line' aria-label={t('remove', { n: i + 1 })} onClick={() => show(picked.filter((x) => x !== p))}>
                            <CloseIcon className='w-4 h-4' />
                        </button>
                    </div>
                ))}
                {picked.length < MAX_IMAGES && (
                    <label className='chip aspect-square !min-h-0 !border-dashed cursor-pointer'>
                        <input type='file' accept='image/*' multiple disabled={busy} onChange={(e) => { add(e.target.files); e.target.value = '' }} />
                        <ImageIcon className='w-7 h-7' />
                        {busy ? t('preparing') : t('add')}
                    </label>
                )}
            </div>
            <p className='mt-2 text-sm text-muted'>{t('hint', { max: MAX_IMAGES })}</p>
            <p role='alert' className={problem ? 'errortext text-bad mt-1' : 'hidden'}>{problem && t('tooBig')}</p>
        </fieldset>
    )
}
