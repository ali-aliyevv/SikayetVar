import { useTranslations } from 'next-intl'
import { VerifiedIcon } from '@components/icons'

/** Marka adı; təsdiqlənibsə yanında nişan. */
export default function BrandName({ name, verified, icon = 'w-[1em] h-[1em]' }: { name: string, verified: number | boolean, icon?: string }) {
    const t = useTranslations('Brand')
    if (!verified) return name
    return (
        <>
            {name}
            <span className='inline-block align-[-0.14em] ml-[0.3em] text-iris' title={t('verified')}>
                <VerifiedIcon className={icon} /><span className='sr-only'>{t('verified')}</span>
            </span>
        </>
    )
}
