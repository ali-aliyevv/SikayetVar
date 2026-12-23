import PageShell from '@components/PageShell'

/** Tək formalı səhifələr (şifrə bərpası, e-poçt təsdiqi) giriş səhifəsi ilə eyni görünür. */
export default function FormCard({ title, text, children }: { title: string, text?: string, children: React.ReactNode }) {
    return (
        <PageShell wide className='bg-pink'>
            <div className='container-page grid place-items-center py-10 lg:py-16 min-h-[min(calc(100svh-74px),640px)]'>
                <div className='bg-canvas rounded-[32px] p-6 sm:p-10 w-full max-w-[460px] shadow-[0_40px_80px_-40px_rgb(60_0_20/0.6)] animate-rise'>
                    <h1 className='text-[28px] font-bold'>{title}</h1>
                    {text && <p className='mt-3 text-muted'>{text}</p>}
                    <div className='mt-7'>{children}</div>
                </div>
            </div>
        </PageShell>
    )
}
