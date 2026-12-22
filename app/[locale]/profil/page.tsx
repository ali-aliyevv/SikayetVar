import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { PenIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { requireUser } from '@lib/auth'
import { get } from '@lib/db'
import { complaintsByUser, userStats } from '@lib/queries'
import { formatNumber, initial } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Profile'))('title') }
}

export default async function Page() {
    const user = await requireUser('/profil')
    const t = await getTranslations('Profile')
    const tHome = await getTranslations('Home')
    const locale = await getLocale()
    const complaints = complaintsByUser(user.id)
    const stats = userStats(user.id)
    const brand = user.brand_id ? get<{ name: string, slug: string }>('SELECT name, slug FROM brands WHERE id = ?', user.brand_id) : undefined
    return (
        <PageShell>
            <div className='flex flex-wrap items-center gap-5 sm:gap-7'>
                <div className='grid place-items-center w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-violent text-iris text-4xl sm:text-5xl font-semibold animate-pop' aria-hidden='true'>{initial(user.name)}</div>
                <div className='min-w-0'>
                    <PageTitle>{user.name}</PageTitle>
                    <p className='mt-1 text-muted break-words'>{user.email}</p>
                </div>
            </div>
            {brand && (
                <p className='bg-violent rounded-3xl p-5 mt-8'>
                    {t.rich('represent', { brand: brand.name, link: (name) => <Link href={`/markalar/${brand.slug}`} className='font-bold underline underline-offset-4'>{name}</Link> })}
                </p>
            )}
            <dl className='grid sm:grid-cols-3 gap-4 lg:gap-5 mt-10'>
                {(['total', 'resolved', 'supports'] as const).map((key) => (
                    <div key={key} className='bg-violent rounded-3xl p-5 sm:p-6'>
                        <dt className='text-muted'>{t(key)}</dt>
                        <dd className='text-3xl font-semibold mt-2'>{formatNumber(stats[key], locale)}</dd>
                    </div>
                ))}
            </dl>
            <div className='flex flex-wrap items-center justify-between gap-4 mt-14'>
                <h2 className='text-gray text-3xl font-bold'>{t('mine')}</h2>
                <Link href='/sikayet-yaz' className='pinkbutton'><PenIcon /> {tHome('write')}</Link>
            </div>
            {complaints.length === 0 && <p className='mt-4 text-muted'>{t('empty')}</p>}
            <div className='complaintgrid mt-7'>
                {complaints.map((c) => (
                    <div key={c.id}>
                        <Minicomplaint complaint={c} />
                        {!!c.hidden && <p className='text-sm text-bad mt-2'>{t('hidden')}</p>}
                    </div>
                ))}
            </div>
        </PageShell>
    )
}
