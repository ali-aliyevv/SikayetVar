import { getTranslations } from 'next-intl/server';
import Marquee from '@components/Marquee';
import { ArrowIcon } from '@components/icons';
import { Link } from '@i18n/navigation';
import { popularComplaints, type Complaint } from '@lib/queries';
import Minicomplaint from './Minicomplaint';

// Sətir öz-özünə axır; ikinci nüsxə yalnız keçidin kəsilməməsi üçündür.
function Row({ items }: { items: Complaint[] }) {
  return (
    <div className='carousel-row'>
      <div className='carousel-inner'>
        {[false, true].map((copy) => (
          <div key={String(copy)} className={`carousel-group ${copy ? 'carousel-copy' : ''}`} aria-hidden={copy}>
            {items.map((c) => <Minicomplaint key={c.id} complaint={c} copy={copy} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

async function PopularComplaint() {
  const t = await getTranslations('Home');
  const complaints = await popularComplaints(12);
  const half = Math.ceil(complaints.length / 2);

  return (
    <section className='pt-20 pb-12 lg:pt-28'>
      <div className='container-page flex flex-wrap items-end justify-between gap-x-6 gap-y-2 reveal'>
        <h2 className='sectiontitle'>{t('popular')}</h2>
        {complaints.length > 0 && (
          <Link href='/sikayetler?sort=meshur' className='navlink gap-2 text-rosetext font-semibold group'>
            {t('all')} <ArrowIcon className='w-5 h-5 transition-transform duration-300 group-hover:translate-x-1' />
          </Link>
        )}
      </div>
      {complaints.length >= 8 ? (
        <div className='mt-8 lg:mt-12 reveal'>
          <Marquee>
            <div className='carousel-wrapper'>
              <Row items={complaints.slice(0, half)} />
              <Row items={complaints.slice(half)} />
            </div>
          </Marquee>
        </div>
      ) : complaints.length > 0 ? (
        <div className='container-page complaintgrid mt-10'>
          {complaints.map((c) => <Minicomplaint key={c.id} complaint={c} />)}
        </div>
      ) : (
        <div className='container-page mt-10'>
          <p>{t('empty')}</p>
          <Link href='/sikayet-yaz' className='pinkbutton mt-6'>{t('write')}</Link>
        </div>
      )}
    </section>
  );
}

export default PopularComplaint;
