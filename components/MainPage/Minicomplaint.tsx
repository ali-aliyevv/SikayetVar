import { ViewTransition } from 'react'
import { useFormatter } from 'next-intl'
import { Link } from '@i18n/navigation'
import type { Complaint } from '@lib/queries'
import ComplaintCard from './ComplaintCard'

// Karta klikləyəndə o böyüyüb şikayətin səhifəsinə çevrilir (eyni adlı ViewTransition: app/[locale]/sikayetler/[id]).
function Minicomplaint({ complaint, copy }: { complaint: Complaint, copy?: boolean }) {
    const format = useFormatter()
    const card = (
        <Link href={`/sikayetler/${complaint.id}`} className='complaintcomponentdimension' tabIndex={copy ? -1 : undefined}>
            <ComplaintCard complaint={complaint} time={format.relativeTime(complaint.created_at, Date.now())} />
        </Link>
    )
    if (copy) return card
    return <ViewTransition name={`complaint-${complaint.id}`} share='morph' default='none'>{card}</ViewTransition>
}

export default Minicomplaint
