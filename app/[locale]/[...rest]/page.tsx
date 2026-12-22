import { notFound } from 'next/navigation'

// Tanınmayan ünvanlar da istifadəçinin dilində 404 səhifəsi göstərir.
export default function Page() {
    notFound()
}
