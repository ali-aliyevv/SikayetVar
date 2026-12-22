import { useTranslations } from 'next-intl'
import { Link } from '@i18n/navigation'

export default function Pager({ page, pages, href }: { page: number, pages: number, href: (page: number) => string }) {
    const t = useTranslations('List')
    if (pages < 2) return null
    return (
        <nav aria-label={t('pages')} className='flex items-center justify-center gap-5 mt-12'>
            {page > 1 && <Link className='graybutton' href={href(page - 1)} rel='prev'>{t('previous')}</Link>}
            <span className='tabular-nums'>{page} / {pages}</span>
            {page < pages && <Link className='graybutton' href={href(page + 1)} rel='next'>{t('next')}</Link>}
        </nav>
    )
}
