import PageShell from '@components/PageShell'
import PageTitle from '@components/PageTitle'
import { CONTACT_EMAIL } from '@lib/site'

/** Qaydalar və məxfilik səhifələrinin ümumi görünüşü. */
export default function LegalPage({ title, updated, intro, sections, contact }: { title: string, updated: string, intro: string, sections: { title: string, text: string }[], contact: string }) {
    return (
        <PageShell>
            <PageTitle>{title}</PageTitle>
            <p className='mt-3 text-muted'>{updated}</p>
            <div className='max-w-[68ch]'>
                <p className='mt-7 text-lg leading-8'>{intro}</p>
                {sections.map((s) => (
                    <section key={s.title} className='mt-9'>
                        <h2 className='text-xl font-bold'>{s.title}</h2>
                        <p className='mt-2 leading-7 whitespace-pre-line'>{s.text}</p>
                    </section>
                ))}
                {CONTACT_EMAIL && <p className='mt-9'>{contact} <a href={`mailto:${CONTACT_EMAIL}`} className='underline underline-offset-4'>{CONTACT_EMAIL}</a></p>}
            </div>
        </PageShell>
    )
}
