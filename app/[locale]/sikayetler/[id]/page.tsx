import { cache, ViewTransition } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import { deleteComment, reopenComplaint } from '@app/actions'
import { toggleHidden } from '@app/admin-actions'
import BrandName from '@components/BrandName'
import { DeleteButton, ReportButton, ResolveButton, ShareButton, SupportButton } from '@components/ComplaintActions'
import { CommentForm, SubmitButton } from '@components/Forms'
import Gallery from '@components/Gallery'
import LiveFace from '@components/LiveFace'
import Minicomplaint from '@components/MainPage/Minicomplaint'
import MoodFace from '@components/MoodFace'
import PageShell from '@components/PageShell'
import StatusBadge from '@components/StatusBadge'
import VisitPing from '@components/VisitPing'
import CategoryIcon from '@components/icons/CategoryIcon'
import { BackIcon, CheckIcon, FileIcon, HandsIcon, PinIcon, StarIcon } from '@components/icons'
import { Link } from '@i18n/navigation'
import { currentUser } from '@lib/auth'
import { get } from '@lib/db'
import { brandMood, complaintMood } from '@lib/mood'
import { brandBySlug, commentsFor, complaintById, imagesFor, relatedComplaints } from '@lib/queries'
import { regionById } from '@lib/regions'
import { counted, duration, initial } from '@lib/site'

type Props = { params: Promise<{ id: string }> }

// Başlıq və səhifə eyni şikayəti soruşur, baza bir dəfə oxunur.
const findComplaint = cache(complaintById)

async function load(params: Props['params']) {
    const { id } = await params
    const complaint = /^\d{1,15}$/.test(id) ? await findComplaint(Number(id)) : undefined
    const user = await currentUser()
    if (!complaint || (complaint.hidden && user?.role !== 'admin' && user?.id !== complaint.user_id)) notFound()
    return { complaint, user }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { complaint } = await load(params)
    return {
        title: `${complaint.brand}: ${complaint.title}`,
        description: complaint.body.slice(0, 160),
        ...(complaint.hidden && { robots: { index: false } }),
    }
}

export default async function Page({ params }: Props) {
    const { complaint, user } = await load(params)
    const t = await getTranslations('Complaint')
    const tCategory = await getTranslations('Categories')
    const tMood = await getTranslations('Mood')
    const tBrand = await getTranslations('Brands')
    const format = await getFormatter()
    const locale = await getLocale()

    const [comments, related, foundBrand, images, support] = await Promise.all([
        commentsFor(complaint.id),
        relatedComplaints(complaint, 3),
        brandBySlug(complaint.brand_slug),
        imagesFor(complaint.id),
        user ? get('SELECT 1 FROM supports WHERE complaint_id = ? AND user_id = ?', complaint.id, user.id) : undefined,
    ])
    const brand = foundBrand!
    const region = regionById(complaint.region)
    const isOwner = user?.id === complaint.user_id
    const resolved = complaint.status === 'resolved'
    const mood = complaintMood(complaint)
    const supported = !!support
    const date = (at: number) => format.dateTime(at, { day: 'numeric', month: 'long', year: 'numeric' })
    const id = <input type='hidden' name='id' value={complaint.id} />

    const later = (at: number) => {
        const { unit, count } = duration(at - complaint.created_at)
        return unit === 'underHour' ? t('underHour') : t(unit === 'hours' ? 'hoursLater' : 'daysLater', counted(count, locale))
    }
    const reply = comments.find((m) => m.official)
    const steps = [
        { done: true, text: t('written'), note: date(complaint.created_at) },
        ...(reply || !resolved ? [{ done: !!reply, text: reply ? t('replied') : t('waitingReply'), note: reply && later(reply.created_at) }] : []),
        { done: resolved, text: resolved ? t('resolved') : t('waitingResolution'), note: complaint.resolved_at && later(complaint.resolved_at) },
    ]

    return (
        <PageShell>
            <VisitPing complaintId={complaint.id} />
            <Link href='/sikayetler' className='navlink gap-2 text-muted group'>
                <BackIcon className='w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1' /> {t('back')}
            </Link>
            {!!complaint.hidden && <p className='graycard px-5 py-3 mt-4'>{t('hidden')}</p>}

            <div className='grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 lg:gap-8 items-start mt-4'>
                <ViewTransition name={`complaint-${complaint.id}`} share='morph' default='none'>
                    <article className='graycard !rounded-[28px] p-5 sm:p-8 lg:p-10'>
                        <div className='flex flex-wrap items-center justify-between gap-4'>
                            <div className='flex items-center gap-4 min-w-0'>
                                <div className='profilephoto !w-14 !h-14 !text-2xl'>
                                    <span aria-hidden='true'>{initial(complaint.author)}</span>
                                    <LiveFace level={mood} label={tMood(String(mood) as '0')} className='absolute -right-2 -bottom-1 w-7 rounded-full ring-2 ring-card' />
                                </div>
                                <div className='min-w-0'>
                                    <p className='truncate font-medium'>{complaint.author}</p>
                                    <p className='text-sm text-muted'>{date(complaint.created_at)}, {t('views', counted(complaint.views, locale))}</p>
                                </div>
                            </div>
                            <StatusBadge status={complaint.status} />
                        </div>

                        <h1 className='text-[clamp(1.6rem,3.4vw,2.5rem)] font-bold mt-8 break-words'>{complaint.title}</h1>
                        <p className='flex flex-wrap items-center gap-x-5 gap-y-1 mt-4'>
                            <Link href={`/markalar/${complaint.brand_slug}`} className='text-rosetext font-bold hover:underline underline-offset-4 py-1.5'><BrandName name={complaint.brand} verified={complaint.brand_verified} /></Link>
                            <Link href={`/sikayetler?category=${complaint.category}`} className='inline-flex items-center gap-2 text-muted hover:text-ink transition-colors py-1.5'>
                                <CategoryIcon name={complaint.category} className='h-5' /> {tCategory(complaint.category)}
                            </Link>
                            {region && (
                                <Link href={`/sikayetler?region=${region.id}`} className='inline-flex items-center gap-1.5 text-muted hover:text-ink transition-colors py-1.5'>
                                    <PinIcon /> {region[locale]}
                                </Link>
                            )}
                        </p>
                        <p className='mt-6 text-lg leading-8 whitespace-pre-line break-words max-w-prose'>{complaint.body}</p>
                        {images.length > 0 && <Gallery images={images} />}
                        {complaint.supports > 0 && (
                            <p className='flex items-center gap-2.5 mt-8 font-medium'><HandsIcon filled className='w-5 h-5 shrink-0 text-rosetext' /> {t('supporters', counted(complaint.supports, locale))}</p>
                        )}

                        <div className='flex flex-wrap items-center gap-3 mt-7'>
                            {isOwner && (resolved
                                ? <form action={reopenComplaint}>{id}<SubmitButton className='graybutton'>{t('reopen')}</SubmitButton></form>
                                : <ResolveButton id={complaint.id} />)}
                            {!isOwner && <SupportButton id={complaint.id} supported={supported} count={complaint.supports} signedIn={!!user} />}
                            <ShareButton title={`${complaint.brand}: ${complaint.title}`} />
                            {isOwner && !resolved && <Link href={`/sikayetler/${complaint.id}/erize`} className='graybutton'><FileIcon /> {t('letter')}</Link>}
                            {isOwner && <DeleteButton id={complaint.id} />}
                            {user && !isOwner && user.role !== 'admin' && <ReportButton id={complaint.id} />}
                            {user?.role === 'admin' && (
                                <form action={toggleHidden}>{id}
                                    <SubmitButton className='graybutton'>{complaint.hidden ? t('show') : t('hide')}</SubmitButton>
                                </form>
                            )}
                        </div>
                        {isOwner && complaint.status === 'open' && Date.now() - complaint.created_at > 7 * 86400000 && <p className='mt-5 text-muted max-w-prose'>{t('letterHint')}</p>}
                    </article>
                </ViewTransition>

                <aside className='grid sm:grid-cols-2 lg:grid-cols-1 gap-6 lg:sticky lg:top-28 animate-rise [animation-delay:120ms]'>
                    <section className='graycard !rounded-[28px] p-6'>
                        <h2 className='text-lg font-bold tracking-normal'>{t('progress')}</h2>
                        <ol className='timeline mt-5'>
                            {steps.map((s) => (
                                <li key={s.text} data-done={s.done}>
                                    <span className={`absolute left-0 top-0 grid place-items-center w-7 h-7 rounded-full ${s.done ? 'bg-iris text-canvas' : 'border-2 border-line'}`}>
                                        {s.done && <CheckIcon className='w-4 h-4' />}
                                    </span>
                                    <p className={s.done ? 'font-medium' : 'text-muted'}>{s.text}</p>
                                    {s.note && <p className='text-sm text-muted'>{s.note}</p>}
                                </li>
                            ))}
                        </ol>
                        {complaint.rating && (
                            <p className='flex mt-5 text-star'>
                                <span className='sr-only'>{t('rating', { rating: complaint.rating })}</span>
                                {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} className={`w-6 h-6 ${n > complaint.rating! ? 'text-line' : ''}`} />)}
                            </p>
                        )}
                    </section>

                    <Link href={`/markalar/${brand.slug}`} className='brandcard'>
                        <span className='flex items-center gap-4'>
                            <MoodFace level={brandMood(brand.total, brand.resolved)} className='w-14' />
                            <span className='min-w-0'>
                                <span className='block font-bold text-lg leading-snug break-words'><BrandName name={brand.name} verified={brand.verified} /></span>
                                <span className='block text-muted'>{tBrand('complaints', counted(brand.total, locale))}</span>
                            </span>
                        </span>
                        <span className='block mt-4'>{tBrand('resolvedShare', { percent: Math.round((brand.resolved / Math.max(1, brand.total)) * 100) })}</span>
                    </Link>
                </aside>

                <section className='min-w-0 mt-6'>
                    <h2 className='text-gray text-3xl font-bold'>{t('comments', counted(comments.length, locale))}</h2>
                    {comments.length === 0 && <p className='mt-4 text-muted'>{t('noComments')}</p>}
                    {comments.map((m) => (
                        <div key={m.id} className={`mt-5 p-5 sm:p-6 rounded-3xl ${m.official ? 'bg-violent' : 'graycard'}`}>
                            <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1'>
                                <p className='font-semibold break-words'>{m.official ? t('official', { brand: complaint.brand }) : m.author}</p>
                                <p className='text-sm text-muted'>{date(m.created_at)}</p>
                            </div>
                            <p className='mt-2 whitespace-pre-line break-words max-w-prose'>{m.body}</p>
                            {user && (user.id === m.user_id || user.role === 'admin' ? (
                                <form action={deleteComment}>
                                    <input type='hidden' name='commentId' value={m.id} />
                                    <button className='text-sm underline underline-offset-4 text-muted min-h-11'>{t('delete')}</button>
                                </form>
                            ) : <ReportButton id={complaint.id} commentId={m.id} className='inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors min-h-11 mt-1' />)}
                        </div>
                    ))}
                    <div id='cavab' className='scroll-mt-28' />
                    {user
                        ? <CommentForm key={comments.length} id={complaint.id} official={user.role === 'brand' && user.brand_id === complaint.brand_id} />
                        : <p className='mt-6'>{t.rich('login', { link: (text) => <Link className='text-rosetext font-bold underline underline-offset-4' href={`/giris?next=/sikayetler/${complaint.id}`}>{text}</Link> })}</p>}
                </section>
            </div>

            {related.length > 0 && (
                <section className='mt-20'>
                    <h2 className='text-gray text-3xl font-bold'>{t('related')}</h2>
                    <div className='complaintgrid mt-7'>{related.map((c) => <Minicomplaint key={c.id} complaint={c} />)}</div>
                </section>
            )}
        </PageShell>
    )
}
