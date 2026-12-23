'use client'
import { useEffect } from 'react'
import { useRouter } from '@i18n/navigation'

/** Bildirişlər görünəndən sonra oxunmuş sayılır. */
export default function MarkRead() {
    const router = useRouter()
    useEffect(() => {
        const timer = setTimeout(() => fetch('/api/notifications', { method: 'POST' }).catch(() => { }), 800)
        return () => { clearTimeout(timer); router.refresh() }
    }, [router])
    return null
}
