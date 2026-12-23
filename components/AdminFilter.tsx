import Form from 'next/form'
import { useLocale, useTranslations } from 'next-intl'
import AutoSubmit from '@components/AutoSubmit'
import { SearchIcon } from '@components/icons'
import { getPathname } from '@i18n/navigation'

/** Admin siyahılarının axtarış sahəsi və istəyə bağlı seçimi. */
export default function AdminFilter({ href, q, placeholder, select }: { href: string, q: string, placeholder: string, select?: { name: string, label: string, value: string, options: [string, string][] } }) {
    const t = useTranslations('Search')
    return (
        <Form key={q + select?.value} action={getPathname({ href, locale: useLocale() })} scroll={false} className='flex flex-wrap gap-3 mb-7'>
            <span className='relative flex-1 min-w-60 max-w-lg'>
                <input className='field !mt-0 !pr-14' type='search' name='q' defaultValue={q} placeholder={placeholder} aria-label={placeholder} />
                <button className='iconbutton !absolute right-0.5 top-0.5' aria-label={t('submit')}><SearchIcon /></button>
            </span>
            {select && (
                <AutoSubmit name={select.name} defaultValue={select.value} aria-label={select.label} className='field !mt-0 !w-auto max-w-full'>
                    {select.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </AutoSubmit>
            )}
        </Form>
    )
}
