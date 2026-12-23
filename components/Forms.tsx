'use client'
import { useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useTranslations } from 'next-intl'
import { requestReset, resendVerification, resetPassword, verifyEmail } from '@app/account-actions'
import { addComment, login, register } from '@app/actions'
import { Link } from '@i18n/navigation'
import { CheckIcon, EyeIcon } from '@components/icons'
import useForm from '@components/useForm'

export function SubmitButton({ children, className = 'pinkbutton', busy = false }: { children: React.ReactNode, className?: string, busy?: boolean }) {
    const t = useTranslations('Forms')
    const pending = useFormStatus().pending || busy
    return <button className={className} disabled={pending}>{pending ? t('wait') : children}</button>
}

// Forma göndəriləndən sonra açılan səhifə yuxarıdan başlasın.
export const useScrollTopOnLeave = () => useEffect(() => () => window.scrollTo(0, 0), [])

export function ErrorText({ state }: { state: ReturnType<typeof useForm>['state'] }) {
    const t = useTranslations('Errors')
    return <p role='alert' className={state?.error ? 'errortext text-bad' : 'hidden'}>{state?.error && t(state.error)}</p>
}

/** Forma uğurla göndəriləndə görünən təsdiq mətni. */
export function DoneText({ show, children }: { show?: boolean, children: React.ReactNode }) {
    return (
        <div role='status' className={show ? 'contents' : 'hidden'}>
            {show && <p className='flex items-center gap-2 text-good animate-rise'><CheckIcon className='w-5 h-5 shrink-0' /> <span>{children}</span></p>}
        </div>
    )
}

function PasswordField({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
    const t = useTranslations('Forms')
    const [shown, setShown] = useState(false)
    return (
        <div>
            <label htmlFor='password'>{label}</label>
            <div className='relative'>
                <input id='password' className='field !pr-14' type={shown ? 'text' : 'password'} name='password' required {...input} />
                <button
                    type='button'
                    className={`iconbutton !absolute right-0.5 top-0.5 ${shown ? 'text-iristext' : 'text-muted'}`}
                    aria-label={shown ? t('hidePassword') : t('showPassword')}
                    onClick={() => setShown(!shown)}
                >
                    <EyeIcon />
                </button>
            </div>
        </div>
    )
}

export function LoginForm({ next }: { next: string }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(login)
    useScrollTopOnLeave()
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-5'>
            <input type='hidden' name='next' value={next} />
            <label>{t('email')}<input className='field' type='email' name='email' autoComplete='email' required /></label>
            <PasswordField label={t('password')} autoComplete='current-password' />
            <ErrorText state={state} />
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('login')}</SubmitButton>
            <Link href='/sifre-berpasi' className='self-center text-muted underline underline-offset-4 py-1.5'>{t('forgot')}</Link>
        </form>
    )
}

export function RegisterForm({ next }: { next: string }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(register)
    useScrollTopOnLeave()
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-5'>
            <input type='hidden' name='next' value={next} />
            <label>{t('name')}<input className='field' name='name' autoComplete='nickname' minLength={2} maxLength={40} required /></label>
            <label>{t('emailHint')}<input className='field' type='email' name='email' autoComplete='email' required /></label>
            <PasswordField label={t('newPassword')} autoComplete='new-password' minLength={8} />
            <label className='flex items-start gap-3 text-[15px] leading-snug'>
                <input type='checkbox' name='terms' className='checkbox' required />
                <span>{t.rich('terms', {
                    terms: (text) => <Link href='/qaydalar' target='_blank' className='underline underline-offset-4'>{text}</Link>,
                    privacy: (text) => <Link href='/mexfilik' target='_blank' className='underline underline-offset-4'>{text}</Link>,
                })}</span>
            </label>
            <ErrorText state={state} />
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('register')}</SubmitButton>
        </form>
    )
}

export function CommentForm({ id, official }: { id: number, official: boolean }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(addComment)
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-4 mt-6'>
            <input type='hidden' name='id' value={id} />
            <label>{official ? t('officialComment') : t('comment')}
                <textarea className='field field-sizing-content min-h-28 max-h-96' name='body' rows={3} minLength={2} maxLength={2000} required />
            </label>
            <ErrorText state={state} />
            <div><SubmitButton busy={busy} className='pinkbutton px-8'>{t('send')}</SubmitButton></div>
        </form>
    )
}

/** Şifrəni unudanlar: e-poçta link göndərilir. */
export function ForgotForm() {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(requestReset)
    if (state?.done) return <DoneText show>{t('resetSent')}</DoneText>
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-5'>
            <label>{t('email')}<input className='field' type='email' name='email' autoComplete='email' required /></label>
            <ErrorText state={state} />
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('sendLink')}</SubmitButton>
        </form>
    )
}

export function ResetForm({ token }: { token: string }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(resetPassword)
    useScrollTopOnLeave()
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-5'>
            <input type='hidden' name='token' value={token} />
            <PasswordField label={t('newPassword')} autoComplete='new-password' minLength={8} />
            <ErrorText state={state} />
            {state?.error === 'linkExpired' && <Link href='/sifre-berpasi' className='underline underline-offset-4 py-1.5'>{t('newLink')}</Link>}
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('savePassword')}</SubmitButton>
        </form>
    )
}

export function VerifyForm({ token }: { token: string }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(verifyEmail)
    if (state?.done) return (
        <div className='grid gap-6 justify-items-start'>
            <DoneText show>{t('verified')}</DoneText>
            <Link href='/sikayet-yaz' className='pinkbutton'>{t('goWrite')}</Link>
        </div>
    )
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-col gap-5'>
            <input type='hidden' name='token' value={token} />
            <ErrorText state={state} />
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('verify')}</SubmitButton>
        </form>
    )
}

export function ResendForm() {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(resendVerification)
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-wrap items-center gap-4'>
            {state?.done ? <DoneText show>{t('linkSent')}</DoneText> : <SubmitButton busy={busy} className='graybutton'>{t('resend')}</SubmitButton>}
            <ErrorText state={state} />
        </form>
    )
}
