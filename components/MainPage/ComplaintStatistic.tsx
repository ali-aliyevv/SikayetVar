import { getTranslations } from 'next-intl/server';
import { LinesIcon, PeopleIcon, VisitorsIcon } from '@components/icons';
import { siteStats } from '@lib/queries';
import Statisticcomponent from './Statisticcomponent';

async function ComplaintStatistic() {
  const t = await getTranslations('Home');
  const stats = await siteStats();
  return (
    <section className='container-page pt-12 pb-24 lg:pt-16 lg:pb-32'>
      <h2 className='sectiontitle reveal'>{t('statistics')}</h2>
      <div className='grid md:grid-cols-3 gap-5 lg:gap-6 mt-8 lg:mt-12'>
        <Statisticcomponent componentsicon={<PeopleIcon className='h-[74px]' />} componentscat={t('users')} catcounter={stats.users} />
        <Statisticcomponent componentsicon={<LinesIcon className='h-[74px]' />} componentscat={t('resolved')} catcounter={stats.resolved} />
        <Statisticcomponent componentsicon={<VisitorsIcon className='h-[74px]' />} componentscat={t('visitors')} catcounter={stats.visitors} />
      </div>
    </section>
  );
}

export default ComplaintStatistic;
