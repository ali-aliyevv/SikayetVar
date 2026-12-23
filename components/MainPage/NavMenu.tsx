'use client'
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { logout } from '@app/actions';
import LanguageSwitch from '@components/LanguageSwitch';
import Logo from '@components/Logo';
import NotificationBell from '@components/NotificationBell';
import ThemeToggle from '@components/ThemeToggle';
import { Link, usePathname } from '@i18n/navigation';

function NavMenu({ name, role, unread }: { name?: string, role?: string, unread: number }) {
  const t = useTranslations('Nav');
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined;

  const account = name
    ? <Link href='/profil' className='pinkbutton' aria-label={`${t('profile')}: ${name}`}><span className='truncate max-w-40 xl:max-w-24 2xl:max-w-40'>{name}</span></Link>
    : <Link href='/giris' className='pinkbutton'>{t('login')}</Link>;

  return (
    <header
      className='Nav'
      onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false) }}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
    >
      <div className='container-page flex flex-wrap items-center gap-x-2 sm:gap-x-3 py-3.5'>
        <Link href='/' className='mr-auto xl:mr-6 rounded-lg' aria-label='ŞikayətVar'><Logo className='w-28 sm:w-32' /></Link>

        <nav id='menu' className='navpanel order-last xl:order-none' data-open={open} aria-label={t('menu')}>
          <div>
            <div className='flex flex-col items-start gap-1 pt-3 pb-4 xl:flex-row xl:items-center xl:gap-5 2xl:gap-6 xl:p-0'>
              <Link href='/sikayetler' className='navlink text-rosetext text-xl font-bold' aria-current={current('/sikayetler')}>{t('complaints')}</Link>
              <Link href='/markalar' className='navlink' aria-current={current('/markalar')}>{t('brands')}</Link>
              <Link href='/reytinq' className='navlink' aria-current={current('/reytinq')}>{t('ranking')}</Link>
              <Link href='/xerite' className='navlink xl:mr-auto' aria-current={current('/xerite')}>{t('map')}</Link>
              <Link href='/haqqimizda' className='navlink xl:hidden 2xl:inline-flex' aria-current={current('/haqqimizda')}>{t('about')}</Link>
              <Link href='/sikayet-yaz' className='navlink' aria-current={current('/sikayet-yaz')}>{t('write')}</Link>
              {role === 'brand' && <Link href='/kabinet' className='navlink' aria-current={current('/kabinet')}>{t('dashboard')}</Link>}
              {role === 'admin' && <Link href='/admin' className='navlink' aria-current={current('/admin')}>{t('admin')}</Link>}
              {name && <form action={logout} className='xl:hidden'><button className='navlink'>{t('logout')}</button></form>}
              <div className='flex flex-wrap items-center gap-3 mt-3 xl:hidden'>
                {account}
                <LanguageSwitch className='sm:hidden' />
              </div>
            </div>
          </div>
        </nav>

        <LanguageSwitch className='hidden sm:inline-flex xl:ml-4' />
        <ThemeToggle />
        {name && <NotificationBell unread={unread} />}
        <div className='hidden xl:block'>{account}</div>
        <button
          type='button'
          className='iconbutton xl:hidden -mr-2'
          aria-expanded={open}
          aria-controls='menu'
          aria-label={t('menu')}
          onClick={() => setOpen(!open)}
        >
          <svg className='burger w-6 h-6' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M3 6H21' /><path d='M3 12H21' /><path d='M3 18H21' />
          </svg>
        </button>
      </div>
    </header>
  );
}

export default NavMenu;
