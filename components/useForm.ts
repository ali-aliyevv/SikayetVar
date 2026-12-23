'use client'
import { startTransition, useActionState } from 'react'
import { unstable_rethrow } from 'next/navigation'
import type { ErrorCode, FormState } from '@lib/form'

type State = { error?: ErrorCode | 'network', done?: true } | null

// <form action> xəta olanda da sahələri boşaldır; onSubmit yazılan mətni saxlayır.
export default function useForm(serverAction: (state: FormState, form: FormData) => Promise<FormState>) {
    const [state, action, busy] = useActionState<State, FormData>(async (_, form) => {
        try {
            return await serverAction(null, form)
        } catch (error) {
            unstable_rethrow(error) // yönləndirmə xəta deyil
            return { error: 'network' }
        }
    }, null)
    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
    }
    return { state, busy, onSubmit }
}
