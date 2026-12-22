import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { PenIcon } from '@components/icons'
import { Link } from '@i18n/navigation'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('About')
    return { title: t('title'), description: t('intro') }
}

export default async function Page() {
    const t = await getTranslations('About')
    const tHome = await getTranslations('Home')
    // Hər addımda üz bir az sakitləşir: qəzəbli, narahat, razı.
    const steps = [
        { face: 5, title: t('step1'), text: t('step1Text') },
        { face: 1, title: t('step2'), text: t('step2Text') },
        { face: 0, title: t('step3'), text: t('step3Text') },
    ]
    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            <p className='mt-6 text-lg sm:text-xl leading-8 sm:leading-9 max-w-[62ch]'>{t('intro')}</p>
            <h2 className='sectiontitle mt-16'>{t('how')}</h2>
            <ol className='grid md:grid-cols-3 gap-5 mt-7'>
                {steps.map((s) => (
                    <li key={s.title} className='bg-violent rounded-3xl p-6 sm:p-8 reveal'>
                        <MoodFace level={s.face} className='w-16' />
                        <h3 className='text-2xl font-semibold mt-6'>{s.title}</h3>
                        <p className='mt-2'>{s.text}</p>
                    </li>
                ))}
            </ol>
            <h2 className='sectiontitle mt-16'>{t('rules')}</h2>
            <ul className='list-disc marker:text-iris pl-5 mt-6 grid gap-2.5 text-lg max-w-prose'>
                <li>{t('rule1')}</li>
                <li>{t('rule2')}</li>
                <li>{t('rule3')}</li>
            </ul>
            <Link href='/sikayet-yaz' className='pinkbutton min-h-12 px-7 mt-11'><PenIcon /> {tHome('write')}</Link>
        </PageShell>
    )
}
