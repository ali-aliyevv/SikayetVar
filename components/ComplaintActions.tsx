'use client'
import { useId, useOptimistic, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { deleteComplaint, reportContent, resolveComplaint, toggleSupport } from '@app/actions'
import { DoneText, ErrorText, SubmitButton } from '@components/Forms'
import LiveFace from '@components/LiveFace'
import { CheckIcon, FlagIcon, HandsIcon, ShareIcon, StarIcon } from '@components/icons'
import useForm from '@components/useForm'
import { confetti } from '@lib/confetti'
import { counted, formatNumber, REPORT_REASONS } from '@lib/site'

const closeDialog = (e: { currentTarget: Element }) => e.currentTarget.closest('dialog')!.close()

export function Dialog({ button, className, title, children }: { button: React.ReactNode, className: string, title: string, children: React.ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null)
    const id = useId()
    return (
        <>
            <button type='button' className={className} onClick={() => ref.current!.showModal()}>{button}</button>
            <dialog ref={ref} className='dialog' aria-labelledby={id} closedby='any'>
                <h2 id={id} className='text-2xl font-bold'>{title}</h2>
                {children}
            </dialog>
        </>
    )
}

export function SupportButton({ id, supported, count, signedIn }: { id: number, supported: boolean, count: number, signedIn: boolean }) {
    const t = useTranslations('Complaint')
    const locale = useLocale()
    // Düymə serverin cavabını gözləmədən dəyişir.
    const [view, flip] = useOptimistic({ supported, count }, (v) => ({ supported: !v.supported, count: v.count + (v.supported ? -1 : 1) }))
    return (
        <form action={async (form) => { if (signedIn) flip(null); await toggleSupport(form) }}>
            <input type='hidden' name='id' value={id} />
            <button className={view.supported ? 'graybutton' : 'pinkbutton'} aria-pressed={view.supported}>
                <HandsIcon key={String(view.supported)} filled={view.supported} className={`w-5 h-5 ${view.supported ? 'text-rosetext animate-pop' : ''}`} />
                {view.supported ? t('supported') : t('support')}
                <span className='tabular-nums'>{formatNumber(view.count, locale)}</span>
            </button>
        </form>
    )
}

export function ShareButton({ title }: { title: string }) {
    const t = useTranslations('Complaint')
    const [copied, setCopied] = useState(false)
    async function share() {
        const url = location.origin + location.pathname
        try {
            if (navigator.share) return await navigator.share({ title, url })
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch { }
    }
    return (
        <button type='button' className='graybutton' onClick={share}>
            {copied ? <CheckIcon className='w-5 h-5 text-good animate-pop' /> : <ShareIcon />}
            <span role='status'>{copied ? t('copied') : t('share')}</span>
        </button>
    )
}

export function DeleteButton({ id }: { id: number }) {
    const t = useTranslations('Dialog')
    return (
        <Dialog button={t('delete')} className='graybutton' title={t('deleteTitle')}>
            <p className='mt-3'>{t('deleteText')}</p>
            <form action={deleteComplaint} className='flex flex-wrap justify-end gap-3 mt-8'>
                <input type='hidden' name='id' value={id} />
                <button type='button' className='graybutton' onClick={closeDialog}>{t('cancel')}</button>
                <SubmitButton>{t('delete')}</SubmitButton>
            </form>
        </Dialog>
    )
}

export function ResolveButton({ id }: { id: number }) {
    const t = useTranslations('Dialog')
    const tComplaint = useTranslations('Complaint')
    const locale = useLocale()
    const [rating, setRating] = useState(5)
    return (
        <Dialog button={<><CheckIcon /> {tComplaint('resolve')}</>} className='pinkbutton' title={t('resolveTitle')}>
            <p className='mt-3'>{t('resolveText')}</p>
            <form action={async (form) => { await resolveComplaint(form); confetti() }}>
                <input type='hidden' name='id' value={id} />
                <LiveFace level={5 - rating} className='w-24 mx-auto mt-7' />
                <div role='radiogroup' aria-label={t('resolveTitle')} className='flex justify-center mt-4'>
                    {[1, 2, 3, 4, 5].map((n) => (
                        <label key={n} className='relative grid place-items-center w-12 h-12 cursor-pointer rounded-full has-focus-visible:outline-2 outline-iris'>
                            <input type='radio' name='rating' value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={t('star', counted(n, locale))} className='absolute inset-0 opacity-0 cursor-pointer' />
                            <StarIcon className={`w-9 h-9 transition-[color,scale] duration-300 ease-spring ${n <= rating ? 'text-star' : 'text-line scale-90'}`} />
                        </label>
                    ))}
                </div>
                <div className='flex flex-wrap justify-end gap-3 mt-8'>
                    <button type='button' className='graybutton' onClick={closeDialog}>{t('cancel')}</button>
                    <SubmitButton>{t('resolve')}</SubmitButton>
                </div>
            </form>
        </Dialog>
    )
}

/** Uyğunsuz məzmunu bildirmək. commentId verilsə şərh, verilməsə şikayət bildirilir. */
export function ReportButton({ id, commentId, className = 'graybutton' }: { id: number, commentId?: number, className?: string }) {
    const t = useTranslations('Report')
    const tDialog = useTranslations('Dialog')
    const { state, busy, onSubmit } = useForm(reportContent)
    return (
        <Dialog button={<><FlagIcon className='w-4 h-4' /> {t('button')}</>} className={className} title={commentId ? t('titleComment') : t('title')}>
            {state?.done ? (
                <div className='grid gap-7 mt-5'>
                    <DoneText show>{t('done')}</DoneText>
                    <button type='button' className='graybutton justify-self-end' onClick={closeDialog}>{t('close')}</button>
                </div>
            ) : (
                <form method='post' onSubmit={onSubmit} className='grid gap-5 mt-5'>
                    <input type='hidden' name='id' value={id} />
                    {commentId && <input type='hidden' name='commentId' value={commentId} />}
                    <fieldset className='grid'>
                        <legend className='sr-only'>{t('reason')}</legend>
                        {REPORT_REASONS.map((r) => (
                            <label key={r} className='flex items-center gap-3 min-h-11 cursor-pointer'>
                                <input type='radio' name='reason' value={r} className='checkbox' required /> {t(r)}
                            </label>
                        ))}
                    </fieldset>
                    <label>{t('note')}<textarea className='field' name='note' rows={2} maxLength={500} /></label>
                    <ErrorText state={state} />
                    <div className='flex flex-wrap justify-end gap-3'>
                        <button type='button' className='graybutton' onClick={closeDialog}>{tDialog('cancel')}</button>
                        <SubmitButton busy={busy}>{t('send')}</SubmitButton>
                    </div>
                </form>
            )}
        </Dialog>
    )
}
