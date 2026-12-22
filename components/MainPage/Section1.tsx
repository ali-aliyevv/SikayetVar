import Form from 'next/form';
import { useLocale, useTranslations } from 'next-intl';
import SearchBox from '@components/SearchBox';
import { PenIcon } from '@components/icons';
import { getPathname, Link } from '@i18n/navigation';
import HeroScene from './HeroScene';
import { ARROW } from './heroPaths';

function Section1() {
  const t = useTranslations('Home');
  const action = getPathname({ href: '/sikayetler', locale: useLocale() });
  return (
    <section className='relative text-white'>
      <div className='herostage absolute inset-0 bg-pink' />
      <div className='container-page relative grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-12 lg:gap-8 pt-12 pb-16 lg:py-14 lg:min-h-[min(calc(100svh-74px),760px)]'>
        <div className='relative max-w-[600px] mx-auto lg:mx-0 text-center lg:text-left'>
          <h1 className='font-bold'>
            <span className='herotitle block animate-rise'>{t('question')}</span>
            <span className='block mt-4 text-2xl sm:text-3xl animate-rise [animation-delay:90ms]'>{t('answer')}</span>
          </h1>
          <div className='relative z-10 max-w-[440px] mx-auto lg:mx-0 mt-9 animate-rise [animation-delay:180ms]'>
            <Form action={action}>
              <SearchBox />
            </Form>
            <Link href='/sikayet-yaz' className='whitebutton w-full sm:w-auto mt-4 px-7 min-h-12'><PenIcon /> {t('write')}</Link>
          </div>
          {/* Əl ilə çəkilmiş ox axtarış sahəsini göstərir */}
          <svg viewBox='-4 -2 210 372' className='heroarrow hidden xl:block absolute left-[474px] bottom-[62px] w-[100px]' fill='none' stroke='currentColor' strokeWidth='6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path pathLength={1} d={ARROW} />
            <path pathLength={1} d='M43 315.5L13.5 326.5L12.5 360' />
          </svg>
        </div>
        <HeroScene className='w-full max-w-[640px] mx-auto' />
      </div>
    </section>
  );
}

export default Section1;
