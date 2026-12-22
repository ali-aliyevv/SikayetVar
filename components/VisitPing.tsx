'use client'
import { useEffect } from 'react'

export default function VisitPing({ complaintId }: { complaintId?: number }) {
    useEffect(() => {
        fetch('/api/visit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ complaintId }),
        }).catch(() => { })
    }, [complaintId])
    return null
}
