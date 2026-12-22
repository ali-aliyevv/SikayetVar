'use client'

// Filtr seçilən kimi forma özü göndərilir.
export default function AutoSubmit(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
    return <select {...props} onChange={(e) => e.currentTarget.form!.requestSubmit()} />
}
