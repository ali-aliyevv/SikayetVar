import { useTranslations } from 'next-intl'
import CategoryIcon from '@components/icons/CategoryIcon'
import { Link } from '@i18n/navigation'
import { CATEGORIES } from '@lib/site'

function Categories() {
  const t = useTranslations('Home')
  const tCategory = useTranslations('Categories')
  return (
    <section className='container-page py-12 lg:py-16'>
      <h2 className='sectiontitle reveal'>{t('categories')}</h2>
      <div className='categories grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-4 mt-8 lg:mt-12 reveal'>
        {CATEGORIES.map((c) => (
          <Link key={c} href={`/sikayetler?category=${c}`} className='categorybank text-center'>
            <span className='categorybankicon'><CategoryIcon name={c} className='h-11' /></span>
            <span>{tCategory(c)}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default Categories
