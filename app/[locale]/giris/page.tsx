import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LoginForm, RegisterForm } from '@components/Forms'
import HeroScene from '@components/MainPage/HeroScene'
import PageShell from '@components/PageShell'
import { Link } from '@i18n/navigation'
import { currentUser, go, safeNext } from '@lib/auth'

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('Auth'))('title') }
}

export default async function Page(props: { searchParams: Promise<{ next?: string | string[], yeni?: string }> }) {
    const searchParams = await props.searchParams
    const t = await getTranslations('Auth')
    const next = safeNext(searchParams.next)
    if (await currentUser()) await go(next)
    const isNew = searchParams.yeni === '1'
    const link = (yeni: boolean) => `/giris?${new URLSearchParams({ ...(yeni && { yeni: '1' }), next })}`
    return (
        <PageShell wide className='bg-pink'>
            <div className='container-page grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] items-center gap-16 py-10 lg:py-16 min-h-[min(calc(100svh-74px),760px)]'>
                <div className='bg-canvas rounded-[32px] p-6 sm:p-10 w-full max-w-[440px] mx-auto shadow-[0_40px_80px_-40px_rgb(60_0_20/0.6)] animate-rise'>
                    <h1 className='text-[28px] font-bold'>{isNew ? t('create') : t('welcome')}</h1>
                    <nav className='segmented w-full my-7' aria-label={t('tabs')}>
                        <Link href={link(false)} replace scroll={false} className='flex-1 min-h-11 font-semibold' aria-current={!isNew ? 'page' : undefined}>{t('login')}</Link>
                        <Link href={link(true)} replace scroll={false} className='flex-1 min-h-11 font-semibold' aria-current={isNew ? 'page' : undefined}>{t('register')}</Link>
                    </nav>
                    {isNew ? <RegisterForm next={next} /> : <LoginForm next={next} />}
                </div>
                <HeroScene className='hidden lg:block w-full max-w-[600px] mx-auto' />
            </div>
        </PageShell>
    )
}
