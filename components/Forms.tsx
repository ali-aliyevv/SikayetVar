'use client'
import { useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useTranslations } from 'next-intl'
import { addComment, assignBrand, login, register } from '@app/actions'
import { EyeIcon } from '@components/icons'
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
    return <p role='alert' className={state ? 'errortext text-bad' : 'hidden'}>{state && t(state.error)}</p>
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

export function AssignBrandForm({ brands }: { brands: { id: number, name: string }[] }) {
    const t = useTranslations('Forms')
    const { state, busy, onSubmit } = useForm(assignBrand)
    return (
        <form method='post' onSubmit={onSubmit} className='flex flex-wrap items-end gap-4 mt-6'>
            <label className='w-full sm:w-72'>{t('userEmail')}<input className='field' type='email' name='email' required /></label>
            <label className='w-full sm:w-72'>{t('brand')}
                <select className='field' name='brand'>
                    <option value=''>{t('noBrand')}</option>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
            </label>
            <SubmitButton busy={busy} className='pinkbutton min-h-12'>{t('save')}</SubmitButton>
            <ErrorText state={state} />
        </form>
    )
}
