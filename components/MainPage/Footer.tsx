import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFacebook, faInstagram, faTwitter } from '@fortawesome/free-brands-svg-icons';
import { getTranslations } from 'next-intl/server';
import FooterLogo from '@img/FooterLogo.png'
import { Link } from '@i18n/navigation';
import { listBrands, popularComplaints } from '@lib/queries'
import { CATEGORIES, SOCIAL } from '@lib/site'

const socials = [
    { name: 'Instagram', icon: faInstagram, url: SOCIAL.instagram },
    { name: 'Facebook', icon: faFacebook, url: SOCIAL.facebook },
    { name: 'Twitter', icon: faTwitter, url: SOCIAL.twitter },
]

function Column({ title, href, links }: { title: string, href: string, links: { href: string, text: string }[] }) {
    return (
        <div className='min-w-0'>
            <h2 className='text-xl font-normal tracking-normal'><Link href={href} className='inline-block py-1'>{title}</Link></h2>
            <ul className='mt-2'>
                {links.map((l) => <li key={l.href}><Link href={l.href} className='block py-1.5 max-w-60 truncate'>{l.text}</Link></li>)}
            </ul>
        </div>
    )
}

async function Footer() {
    const t = await getTranslations('Nav')
    const tFooter = await getTranslations('Footer')
    const tCategory = await getTranslations('Categories')
    const [complaints, brands] = await Promise.all([popularComplaints(3), listBrands(3)])
    return (
        <footer className='footerlayout pt-16 lg:pt-20 pb-12'>
            <div className='container-page'>
                <div className='flex flex-wrap justify-between gap-10'>
                    <div className='flex flex-wrap gap-x-16 gap-y-8'>
                        <Column title={t('complaints')} href='/sikayetler' links={complaints.map((c) => ({ href: `/sikayetler/${c.id}`, text: c.title }))} />
                        <Column title={t('brands')} href='/markalar' links={brands.map((b) => ({ href: `/markalar/${b.slug}`, text: b.name }))} />
                        <Column title={tFooter('categories')} href='/sikayetler' links={CATEGORIES.slice(0, 3).map((c) => ({ href: `/sikayetler?category=${c}`, text: tCategory(c) }))} />
                    </div>
                    <div>
                        <p className='text-xl py-1'>{tFooter('follow')}</p>
                        <div className='flex gap-6 mt-3 text-[28px]'>
                            {socials.map((s) => s.url
                                ? <a key={s.name} href={s.url} aria-label={s.name} target='_blank' rel='noopener noreferrer'><FontAwesomeIcon icon={s.icon} /></a>
                                : <FontAwesomeIcon key={s.name} icon={s.icon} />)}
                        </div>
                    </div>
                </div>
                <ul className='flex flex-wrap gap-x-7 gap-y-1 mt-10'>
                    {([['/reytinq', 'ranking'], ['/xerite', 'map'], ['/markalar-ucun', 'business'], ['/haqqimizda', 'about'], ['/qaydalar', 'terms'], ['/mexfilik', 'privacy']] as const).map(([href, key]) => (
                        <li key={href}><Link href={href} className='block py-1.5'>{t(key)}</Link></li>
                    ))}
                </ul>
                <div className='mt-10'>
                    <img src={FooterLogo.src} alt='' width={208} height={69} className='-ml-1' loading='lazy' />
                    <p className='mt-2'>ŞikayətVar — ©{new Date().getFullYear()}</p>
                </div>
            </div>
        </footer>
    )
}

export default Footer
