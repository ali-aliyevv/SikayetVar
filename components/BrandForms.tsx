'use client'
import { useTranslations } from 'next-intl'
import { inviteToTeam, requestBrand } from '@app/brand-actions'
import { DoneText, ErrorText, SubmitButton } from '@components/Forms'
import useForm from '@components/useForm'
import { CATEGORIES } from '@lib/site'

/** Marka üçün müraciət: own verilibsə Pro paket, verilməyibsə nümayəndəlik. */
export function RequestForm({ own }: { own?: string }) {
    const t = useTranslations('Request')
    const tCategory = useTranslations('Categories')
    const { state, busy, onSubmit } = useForm(requestBrand)
    if (state?.done) return <div className='mt-6'><DoneText show>{t('sent')}</DoneText></div>
    return (
        <form method='post' onSubmit={onSubmit} className='grid sm:grid-cols-2 gap-5 mt-6'>
            {!own && (
                <>
                    <label>{t('brand')}<input className='field' name='brand' minLength={2} maxLength={60} required /></label>
                    <label>{t('category')}
                        <select className='field' name='category' defaultValue='' required>
                            <option value='' disabled>{t('choose')}</option>
                            {CATEGORIES.map((c) => <option key={c} value={c}>{tCategory(c)}</option>)}
                        </select>
                    </label>
                </>
            )}
            <label className='sm:col-span-2'>{own ? t('messagePro') : t('messageRep')}
                <textarea className='field' name='message' rows={4} minLength={10} maxLength={1000} required />
            </label>
            <div className='sm:col-span-2 flex flex-wrap items-center gap-4'>
                <SubmitButton busy={busy} className='pinkbutton min-h-12 px-8'>{t('send')}</SubmitButton>
                <ErrorText state={state} />
            </div>
        </form>
    )
}

export function InviteForm() {
    const t = useTranslations('Request')
    const { state, busy, onSubmit } = useForm(inviteToTeam)
    return (
        <form method='post' onSubmit={onSubmit} className='grid gap-4 mt-5'>
            <label>{t('invite')}<input className='field' type='email' name='email' required /></label>
            <ErrorText state={state} />
            <DoneText show={state?.done}>{t('invited')}</DoneText>
            <div><SubmitButton busy={busy} className='graybutton'>{t('sendInvite')}</SubmitButton></div>
        </form>
    )
}
