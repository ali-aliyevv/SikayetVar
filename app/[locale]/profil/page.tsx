import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { toggleMail } from '@app/account-actions'
import { logout } from '@app/actions'
import { ResendForm, SubmitButton } from '@components/Forms'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import StatGrid from '@components/StatGrid'
import { CheckIcon, PenIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { requireUser } from '@lib/auth'
import { get } from '@lib/db'
import { complaintsByUser, followedBrands, userStats } from '@lib/queries'
import { formatNumber, initial } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Profile'))('title') }
}

export default async function Page() {
    const user = await requireUser('/profil')
    const t = await getTranslations('Profile')
    const tHome = await getTranslations('Home')
    const locale = await getLocale()
    const tNav = await getTranslations('Nav')
    const [following, complaints, stats, brand] = await Promise.all([
        followedBrands(user.id),
        complaintsByUser(user.id),
        userStats(user.id),
        user.brand_id ? get<{ name: string, slug: string }>('SELECT name, slug FROM brands WHERE id = ?', user.brand_id) : undefined,
    ])
    return (
        <PageShell>
            <div className='flex flex-wrap items-center gap-5 sm:gap-7'>
                <div className='grid place-items-center w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-violent text-iris text-4xl sm:text-5xl font-semibold animate-pop' aria-hidden='true'>{initial(user.name)}</div>
                <div className='min-w-0'>
                    <PageTitle>{user.name}</PageTitle>
                    <p className='mt-1 text-muted break-words'>{user.email}</p>
                </div>
                <form action={logout} className='sm:ml-auto'><button className='graybutton'>{tNav('logout')}</button></form>
            </div>
            {brand && (
                <p className='graycard !rounded-3xl p-5 mt-8'>
                    {t.rich('represent', { brand: brand.name, link: (name) => <Link href={`/markalar/${brand.slug}`} className='font-bold underline underline-offset-4'>{name}</Link> })}
                </p>
            )}
            {!user.email_verified_at && (
                <div className='graycard !rounded-3xl p-5 mt-8 flex flex-wrap items-center gap-x-8 gap-y-4'>
                    <p className='flex-1 min-w-60 max-w-prose'>{t('unverifiedEmail')}</p>
                    <ResendForm />
                </div>
            )}
            <div className='mt-10'>
                <StatGrid className='sm:grid-cols-3' items={(['total', 'resolved', 'supports'] as const).map((key) => ({ name: t(key), value: formatNumber(stats[key], locale) }))} />
            </div>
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

            <div className='grid lg:grid-cols-2 gap-6 mt-16 items-start'>
                <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                    <h2 className='text-xl font-bold'>{t('following')}</h2>
                    {following.length === 0 && <p className='mt-3 text-muted'>{t('followHint')}</p>}
                    <ul className='flex flex-wrap gap-2.5 mt-4'>
                        {following.map((b) => <li key={b.id}><Link href={`/markalar/${b.slug}`} className='graybutton'>{b.name}</Link></li>)}
                    </ul>
                </section>
                <section className='graycard !rounded-[28px] p-5 sm:p-8'>
                    <h2 className='text-xl font-bold'>{t('settings')}</h2>
                    {!!user.email_verified_at && <p className='flex items-center gap-2 mt-4'><CheckIcon className='w-5 h-5 text-good' /> {t('verifiedEmail')}</p>}
                    <form action={toggleMail} className='flex flex-wrap items-center justify-between gap-3 mt-4'>
                        <p>{user.notify_email ? t('mailOn') : t('mailOff')}</p>
                        <SubmitButton className='graybutton'>{user.notify_email ? t('turnOff') : t('turnOn')}</SubmitButton>
                    </form>
                    <Link href='/sifre-berpasi' className='inline-block mt-3 underline underline-offset-4 py-2'>{t('password')}</Link>
                </section>
            </div>
        </PageShell>
    )
}
