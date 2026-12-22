import { useTranslations } from 'next-intl'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import PointerFace from '@components/PointerFace'
import { Link } from '@i18n/navigation'

export default function NotFound() {
    const t = useTranslations('NotFound')
    return (
        <PageShell className='text-center py-20 lg:py-28'>
            <PointerFace level={2} className='w-40 sm:w-52 mx-auto mb-10' />
            <PageTitle>{t('title')}</PageTitle>
            <p className='mt-4 text-lg text-muted'>{t('text')}</p>
            <Link href='/sikayetler' className='pinkbutton min-h-12 px-7 mt-9'>{t('action')}</Link>
        </PageShell>
    )
}
