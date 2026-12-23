'use client'
import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { createComplaint } from '@app/actions'
import { ErrorText, SubmitButton, useScrollTopOnLeave } from '@components/Forms'
import ImagePicker from '@components/ImagePicker'
import LiveFace from '@components/LiveFace'
import ComplaintCard from '@components/MainPage/ComplaintCard'
import CategoryIcon from '@components/icons/CategoryIcon'
import { ShieldIcon } from '@components/icons'
import VoiceButton from '@components/VoiceButton'
import useForm from '@components/useForm'
import { DEFAULT_MOOD, faceOf, MOODS } from '@lib/mood'
import { findPrivate, maskPrivate } from '@lib/privacy'
import { CATEGORIES, type Category } from '@lib/site'

const KEY = 'sv_draft'
const EMPTY = { brand: '', category: '' as Category | '', title: '', body: '', region: '', mood: DEFAULT_MOOD }

export default function ComplaintForm({ brands, regions, brand = '', author }: { brands: { name: string, category: Category }[], regions: { id: string, name: string }[], brand?: string, author: string }) {
    const t = useTranslations('Write')
    const tCategory = useTranslations('Categories')
    const tMood = useTranslations('Mood')
    const tCard = useTranslations('Card')
    const { state, busy, onSubmit } = useForm(createComplaint)
    useScrollTopOnLeave()

    const categoryOf = (name: string) => brands.find((b) => b.name.toLowerCase() === name.trim().toLowerCase())?.category
    const [draft, setDraft] = useState({ ...EMPTY, brand, category: categoryOf(brand) ?? '' })
    const [saved, setSaved] = useState(false)

    // Qaralama yalnız bu brauzerdə qalır; mətn səhifə bağlananda itmir.
    useEffect(() => {
        try {
            const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null')
            if (!stored) return
            setDraft((now) => ({ ...now, ...stored, ...(brand && { brand, category: now.category || stored.category }) }))
            setSaved(true)
        } catch { }
    }, [brand])

    function update(change: Partial<typeof draft>) {
        const next = { ...draft, ...change }
        setDraft(next)
        try {
            localStorage.setItem(KEY, JSON.stringify(next))
            setSaved(true)
        } catch { }
    }

    // Danışılan mətn yazılanın sonuna əlavə olunur.
    const setDraftBody = (said: string) => update({ body: `${draft.body.trimEnd()}${draft.body.trim() ? ' ' : ''}${said}`.slice(0, 5000) })

    function clear() {
        localStorage.removeItem(KEY)
        setDraft(EMPTY)
        setSaved(false)
    }

    // Şikayət uğurla göndəriləndə səhifə dəyişir, həmin anda qaralama silinir.
    const sending = useRef(false)
    useEffect(() => { sending.current = busy }, [busy])
    useEffect(() => () => { if (sending.current) localStorage.removeItem(KEY) }, [])

    const secrets = [...new Set(findPrivate(`${draft.title}\n${draft.body}`).map((m) => m.kind))]

    return (
        <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] gap-8 xl:gap-12 items-start'>
            <form method='post' onSubmit={onSubmit} className='graycard p-5 sm:p-8 flex flex-col gap-8'>
                <label>{t('brand')}
                    <input
                        className='field' name='brand' list='brands' value={draft.brand} minLength={2} maxLength={60} autoComplete='off' required
                        onChange={(e) => update({ brand: e.target.value, category: categoryOf(e.target.value) ?? draft.category })}
                    />
                    <datalist id='brands'>{brands.map((b) => <option key={b.name} value={b.name} />)}</datalist>
                </label>

                <fieldset>
                    <legend>{t('category')}</legend>
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2'>
                        {CATEGORIES.map((c) => (
                            <label key={c} className='chip'>
                                <input type='radio' name='category' value={c} checked={draft.category === c} onChange={() => update({ category: c })} required />
                                <CategoryIcon name={c} className='h-7' />
                                {tCategory(c)}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <div className='flex justify-between gap-4'>
                        <label htmlFor='title'>{t('heading')}</label>
                        <span className='text-sm text-muted tabular-nums' aria-hidden='true'>{draft.title.length} / 120</span>
                    </div>
                    <input id='title' className='field' name='title' value={draft.title} onChange={(e) => update({ title: e.target.value })} minLength={10} maxLength={120} placeholder={t('headingPlaceholder')} required />
                </div>

                <div>
                    <div className='flex justify-between gap-4'>
                        <label htmlFor='body'>{t('body')}</label>
                        <span className='text-sm text-muted tabular-nums' aria-hidden='true'>{draft.body.length} / 5000</span>
                    </div>
                    <textarea id='body' className='field field-sizing-content min-h-48 max-h-[70vh]' name='body' value={draft.body} onChange={(e) => update({ body: e.target.value })} rows={7} minLength={30} maxLength={5000} placeholder={t('bodyPlaceholder')} aria-describedby='public' required />
                    <VoiceButton onText={(said) => setDraftBody(said)} />
                    <p id='public' className='mt-2 text-sm text-muted'>{t('publicNote')}</p>
                    <div role='status'>
                        {secrets.length > 0 && (
                            <div className='suggestions flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 rounded-3xl bg-violent px-4 py-3'>
                                <ShieldIcon className='w-6 h-6 shrink-0 text-iristext' />
                                <p className='flex-1 min-w-48'>{t('privateFound', { list: secrets.map((k) => t(`private_${k}`)).join(', ') })}</p>
                                <button type='button' className='graybutton' onClick={() => update({ title: maskPrivate(draft.title), body: maskPrivate(draft.body) })}>{t('mask')}</button>
                            </div>
                        )}
                    </div>
                </div>

                <div>
                    <label htmlFor='mood'>{t('mood')}</label>
                    <div className='flex items-center gap-5 mt-3'>
                        <LiveFace level={draft.mood} className='w-18 sm:w-20' />
                        <div className='flex-1 min-w-0'>
                            <p className='text-xl font-semibold' aria-hidden='true'>{tMood(String(draft.mood) as '1')}</p>
                            <input
                                id='mood' className='moodslider' type='range' name='mood' min={MOODS[0]} max={MOODS.length} step={1}
                                value={draft.mood} onChange={(e) => update({ mood: Number(e.target.value) })}
                                aria-valuetext={tMood(String(draft.mood) as '1')}
                                style={{ '--thumb': faceOf(draft.mood).color } as React.CSSProperties}
                            />
                        </div>
                    </div>
                </div>

                <ImagePicker />

                <label>{t('region')}
                    <select className='field' name='region' value={draft.region} onChange={(e) => update({ region: e.target.value })}>
                        <option value=''>{t('noRegion')}</option>
                        {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                </label>

                <ErrorText state={state} />
                <div className='flex flex-wrap items-center gap-x-6 gap-y-3'>
                    <SubmitButton busy={busy} className='pinkbutton min-h-12 px-8'>{t('submit')}</SubmitButton>
                    {saved && (
                        <p className='text-sm text-muted'>
                            {t('draft')}. <button type='button' className='underline underline-offset-4 min-h-11' onClick={clear}>{t('clearDraft')}</button>
                        </p>
                    )}
                </div>
            </form>

            <aside className='lg:sticky lg:top-28'>
                <h2 className='text-muted'>{t('preview')}</h2>
                <div className='complaintcomponentdimension !w-full mt-3'>
                    <ComplaintCard
                        time={tCard('now')}
                        complaint={{
                            author, mood: draft.mood, status: 'open', views: 0, comments: 0, supports: 0, brand_verified: 0,
                            brand: draft.brand.trim() || t('sampleBrand'),
                            title: draft.title.trim() || t('sampleTitle'),
                            body: draft.body.trim() || t('sampleBody'),
                        }}
                    />
                </div>
            </aside>
        </div>
    )
}
