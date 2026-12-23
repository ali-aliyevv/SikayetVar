'use client'
import { useTranslations } from 'next-intl'
import { assignBrand, saveBrand } from '@app/admin-actions'
import { DoneText, ErrorText, SubmitButton } from '@components/Forms'
import useForm from '@components/useForm'
import { CATEGORIES, type Category } from '@lib/site'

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
            <DoneText show={state?.done}>{t('saved')}</DoneText>
        </form>
    )
}

type Editable = { id: number, name: string, category: Category, website: string | null, verified: number, plan: string, until: string }

/** Marka əlavə etmək (brand yoxdursa) və redaktə etmək. */
export function BrandForm({ brand }: { brand?: Editable }) {
    const t = useTranslations('BrandForm')
    const tForms = useTranslations('Forms')
    const tCategory = useTranslations('Categories')
    const { state, busy, onSubmit } = useForm(saveBrand)
    return (
        <form method='post' onSubmit={onSubmit} className='grid sm:grid-cols-2 lg:grid-cols-3 items-end gap-4 mt-5'>
            {brand && <input type='hidden' name='id' value={brand.id} />}
            <label>{t('name')}<input className='field' name='name' defaultValue={brand?.name} minLength={2} maxLength={60} required /></label>
            <label>{t('category')}
                <select className='field' name='category' defaultValue={brand?.category ?? ''} required>
                    <option value='' disabled>{t('choose')}</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{tCategory(c)}</option>)}
                </select>
            </label>
            <label>{t('website')}<input className='field' name='website' defaultValue={brand?.website ?? ''} placeholder='sayt.az' maxLength={200} /></label>
            <label className='flex items-center gap-3 min-h-12'><input type='checkbox' name='verified' className='checkbox' defaultChecked={!!brand?.verified} /> {t('verified')}</label>
            <label className='flex items-center gap-3 min-h-12'><input type='checkbox' name='pro' className='checkbox' defaultChecked={brand?.plan === 'pro'} /> {t('pro')}</label>
            <label>{t('until')}<input className='field' type='date' name='until' defaultValue={brand?.until} /></label>
            <div className='sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-4'>
                <SubmitButton busy={busy}>{brand ? tForms('save') : t('add')}</SubmitButton>
                <ErrorText state={state} />
                <DoneText show={state?.done}>{tForms('saved')}</DoneText>
            </div>
        </form>
    )
}
