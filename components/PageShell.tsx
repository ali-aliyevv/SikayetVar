import { ViewTransition } from 'react'

// Səhifələrin ümumi çərçivəsi: bir səhifədən digərinə keçəndə məzmun yumşaq dəyişir (styles/globals.css, .page).
export default function PageShell({ wide = false, className = '', children }: { wide?: boolean, className?: string, children: React.ReactNode }) {
    return (
        <ViewTransition enter='page' exit='page' default='none'>
            <div className={`${wide ? '' : 'container-page py-12 lg:py-16'} ${className}`}>{children}</div>
        </ViewTransition>
    )
}
