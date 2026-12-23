'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { FileIcon, ShieldIcon } from '@components/icons'

type Props = { brand: string, title: string, body: string, written: string, today: string, link: string, replied: boolean }

/** Rəsmi ərizə. Yazılan ad və ünvan yalnız bu səhifədədir, serverə göndərilmir. Ərizənin dili həmişə azərbaycancadır. */
export default function Letter({ brand, title, body, written, today, link, replied }: Props) {
    const t = useTranslations('Letter')
    const [form, setForm] = useState({ to: `“${brand}” rəhbərliyinə`, name: '', address: '', contact: '', demand: 'Müraciətimin araşdırılmasını, problemin həll olunmasını və nəticə barədə mənə yazılı cavab verilməsini xahiş edirəm.' })
    const field = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }) })
    const blank = (value: string) => value.trim() || '____________________________'
    return (
        <div className='grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] gap-8 xl:gap-12 items-start mt-9 print:block print:mt-0'>
            <form className='grid gap-5 print:hidden' onSubmit={(e) => { e.preventDefault(); window.print() }}>
                <label>{t('to')}<input className='field' maxLength={160} required {...field('to')} /></label>
                <label>{t('name')}<input className='field' autoComplete='name' maxLength={100} required {...field('name')} /></label>
                <label>{t('address')}<input className='field' autoComplete='street-address' maxLength={200} required {...field('address')} /></label>
                <label>{t('contact')}<input className='field' autoComplete='tel' maxLength={120} required {...field('contact')} /></label>
                <label>{t('demand')}<textarea className='field field-sizing-content' rows={4} maxLength={1000} required {...field('demand')} /></label>
                <p className='flex gap-3 text-sm text-muted'><ShieldIcon className='w-5 h-5 shrink-0 text-iristext' /> {t('privacy')}</p>
                <button className='pinkbutton min-h-12'><FileIcon /> {t('download')}</button>
                <p className='text-sm text-muted'>{t('hint')}</p>
            </form>
            <article className='letter' lang='az'>
                <div className='ml-auto w-[62%] text-left'>
                    <p className='font-semibold'>{blank(form.to)}</p>
                    <p className='mt-3'>{blank(form.name)}</p>
                    <p>Ünvan: {blank(form.address)}</p>
                    <p>Əlaqə: {blank(form.contact)}</p>
                </div>
                <h2 className='text-center text-[1.35em] font-bold tracking-[0.12em] mt-10'>ƏRİZƏ</h2>
                <p className='mt-7'>Bildirirəm ki, {written} tarixində “{brand}” ilə bağlı aşağıdakı problemi ŞikayətVar platformasında açıq şəkildə yazmışam.</p>
                <p className='mt-4 font-semibold'>{title}</p>
                <p className='mt-2 whitespace-pre-line break-words'>{body}</p>
                <p className='mt-4'>{replied ? 'Müraciətimə cavab verilsə də, problem bu günə qədər həll olunmayıb.' : 'Bu günə qədər müraciətimə cavab verilməyib.'}</p>
                <p className='mt-4 whitespace-pre-line break-words'>{form.demand}</p>
                <p className='mt-4 break-all'>Şikayətin ünvanı: {link}</p>
                <div className='flex justify-between gap-8 mt-12'>
                    <p>Tarix: {today}</p>
                    <p>İmza: ____________________</p>
                </div>
            </article>
        </div>
    )
}
