import { useLocale, useTranslations } from 'next-intl'
import MoodFace from '@components/MoodFace'
import StatusBadge from '@components/StatusBadge'
import { CommentIcon, EyeIcon, HandsIcon, VerifiedIcon } from '@components/icons'
import { complaintMood } from '@lib/mood'
import type { Complaint } from '@lib/queries'
import { counted, formatNumber, initial } from '@lib/site'

export type CardData = Pick<Complaint, 'author' | 'views' | 'comments' | 'supports' | 'brand_verified' | 'title' | 'body' | 'brand' | 'status' | 'mood'>

// Kartın içi. Həm siyahılarda, həm də şikayət yazarkən canlı önizləmədə istifadə olunur.
export default function ComplaintCard({ complaint, time }: { complaint: CardData, time: string }) {
    const t = useTranslations('Card')
    const tMood = useTranslations('Mood')
    const locale = useLocale()
    const mood = complaintMood(complaint)
    return (
        <>
            <div className='flex items-center gap-3'>
                <div className='profilephoto'>
                    <span aria-hidden='true'>{initial(complaint.author)}</span>
                    <MoodFace level={mood} label={tMood(String(mood) as '0')} className='absolute -right-1.5 -bottom-1 w-[23px] rounded-full ring-2 ring-card' />
                </div>
                <div className='min-w-0'>
                    <p className='truncate font-medium leading-snug'>{complaint.author}</p>
                    <p className='flex items-center gap-1.5 text-sm text-muted'>
                        <EyeIcon className='w-4 h-4 shrink-0' />
                        <span className='sr-only'>{t('views', counted(complaint.views, locale))}</span>
                        <span aria-hidden='true'>{formatNumber(complaint.views, locale)}</span>
                        {complaint.supports > 0 && (
                            <>
                                <HandsIcon className='w-4 h-4 shrink-0 ml-1' />
                                <span className='sr-only'>{t('supports', counted(complaint.supports, locale))}</span>
                                <span aria-hidden='true'>{formatNumber(complaint.supports, locale)}</span>
                            </>
                        )}
                        <span className='truncate before:content-["·"] before:mr-1.5'>{time}</span>
                    </p>
                </div>
                <p className='ml-auto flex items-center gap-1.5 shrink-0 text-sm'>
                    <CommentIcon className='w-[18px] h-[18px]' /> {t('comments', counted(complaint.comments, locale))}
                </p>
            </div>
            <p className='mt-3 font-semibold leading-snug line-clamp-2 break-words'>{complaint.title}</p>
            <p className='mt-1 text-[15px] leading-snug text-muted line-clamp-2 break-words'>{complaint.body}</p>
            <div className='mt-auto pt-2 flex items-center justify-between gap-3'>
                <span className='flex items-center gap-1.5 min-w-0 text-rosetext font-bold'><span className='truncate'>{complaint.brand}</span>{!!complaint.brand_verified && <VerifiedIcon className='w-4 h-4 shrink-0 text-iris' />}</span>
                <StatusBadge status={complaint.status} />
            </div>
        </>
    )
}
