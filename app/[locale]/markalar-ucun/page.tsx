import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { RequestForm } from '@components/BrandForms'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { CheckIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { currentUser } from '@lib/auth'
import { get } from '@lib/db'
import { brandById, isPro } from '@lib/queries'
import { TEAM_LIMIT } from '@lib/site'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('Business')
    return { title: t('title'), description: t('intro') }
}

const FREE = ['free1', 'free2', 'free3', 'free4'] as const
const PRO = ['pro1', 'pro2', 'pro3', 'pro4', 'pro5'] as const

export default async function Page() {
    const t = await getTranslations('Business')
    const user = await currentUser()
    const own = user?.role === 'brand' && user.brand_id ? await brandById(user.brand_id) : undefined
    const pending = user && !!await get('SELECT 1 FROM brand_requests WHERE user_id = ? AND handled_at IS NULL', user.id)
    const plan = (title: string, price: string, items: string[], strong: boolean) => (
        <section className={`rounded-[32px] p-6 sm:p-9 ${strong ? 'bg-violent' : 'graycard'}`}>
            <h2 className='text-3xl font-bold'>{title}</h2>
            <p className='mt-1 text-muted'>{price}</p>
            <ul className='grid gap-3.5 mt-7'>
                {items.map((i) => <li key={i} className='flex gap-3'><CheckIcon className='w-5 h-5 mt-0.5 shrink-0 text-iris' /> {i}</li>)}
            </ul>
        </section>
    )
    return (
        <PageShell>
            <PageTitle>{t('title')}</PageTitle>
            <p className='mt-5 text-lg sm:text-xl leading-8 max-w-[62ch]'>{t('intro')}</p>
            <div className='grid md:grid-cols-2 gap-5 mt-10'>
                {plan(t('free'), t('freePrice'), FREE.map((k) => t(k)), false)}
                {plan(t('pro'), t('proPrice'), PRO.map((k) => t(k, { max: TEAM_LIMIT })), true)}
            </div>
            <div className='flex items-center gap-5 mt-8'>
                <MoodFace level={0} className='w-14' />
                <p className='max-w-prose font-medium'>{t('promise')}</p>
            </div>

            <section id='muraciet' className='graycard !rounded-[32px] p-6 sm:p-10 mt-14 scroll-mt-28 max-w-4xl'>
                <h2 className='text-2xl font-bold'>{own ? t('askPro') : t('askRep')}</h2>
                <p className='mt-2 text-muted max-w-prose'>{own ? t('askProText') : t('askRepText')}</p>
                {!user ? <Link href='/giris?next=/markalar-ucun' className='pinkbutton mt-6'>{t('login')}</Link>
                    : user.role === 'admin' ? <p className='mt-6'>{t('admin')}</p>
                        : pending ? <p className='mt-6 font-semibold'>{t('pending')}</p>
                            : own && isPro(own) ? <Link href='/kabinet' className='pinkbutton mt-6'>{t('hasPro')}</Link>
                                : <RequestForm own={own?.name} />}
            </section>
        </PageShell>
    )
}
