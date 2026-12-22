export default function PageTitle({ children }: { children: React.ReactNode }) {
    return <h1 className='text-gray text-[clamp(2rem,4.5vw,3.25rem)] font-bold break-words animate-rise'>{children}</h1>
}
