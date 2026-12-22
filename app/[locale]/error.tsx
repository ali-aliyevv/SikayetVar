'use client'
import { useTranslations } from 'next-intl'
import PageTitle from '@components/PageTitle'
import PointerFace from '@components/PointerFace'

export default function ErrorPage({ reset }: { reset: () => void }) {
    const t = useTranslations('Failure')
    return (
        <div className='container-page text-center py-20 lg:py-28'>
            <PointerFace level={3} className='w-40 sm:w-52 mx-auto mb-10' />
            <PageTitle>{t('title')}</PageTitle>
            <p className='mt-4 text-lg text-muted'>{t('text')}</p>
            <button type='button' className='pinkbutton min-h-12 px-7 mt-9' onClick={reset}>{t('action')}</button>
        </div>
    )
}
