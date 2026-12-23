/** Rəqəmli bənövşəyi kartlar: marka səhifəsi, profil, kabinet və admin üçün. */
export default function StatGrid({ items, className = 'grid-cols-2 lg:grid-cols-4' }: { items: { name: string, value: React.ReactNode, note?: React.ReactNode }[], className?: string }) {
    return (
        <dl className={`grid ${className} gap-4 lg:gap-5`}>
            {items.map((i) => (
                <div key={i.name} className='bg-violent rounded-3xl p-5 sm:p-6 min-w-0'>
                    <dt className='text-muted break-words'>{i.name}</dt>
                    <dd className='text-2xl sm:text-3xl font-semibold mt-2'>{i.value}</dd>
                    {i.note && <dd className='text-sm text-muted mt-1'>{i.note}</dd>}
                </div>
            ))}
        </dl>
    )
}
