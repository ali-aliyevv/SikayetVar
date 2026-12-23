'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { MicIcon } from '@components/icons'

// Brauzerin öz nitq tanıması. TypeScript-də hələ tipi yoxdur.
type Recognition = {
    lang: string, continuous: boolean, interimResults: boolean, start(): void, stop(): void, abort(): void,
    onresult: ((e: { resultIndex: number, results: ArrayLike<{ isFinal: boolean, 0: { transcript: string } }> }) => void) | null,
    onerror: ((e: { error: string }) => void) | null, onend: (() => void) | null,
}
const engine = () => {
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>
    return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
const LANGUAGE = { az: 'az-AZ', en: 'en-US', ru: 'ru-RU' }

/** Danışırsınız, mətn özü yazılır. Brauzer dəstəkləmirsə düymə görünmür. */
export default function VoiceButton({ onText }: { onText: (text: string) => void }) {
    const t = useTranslations('Voice')
    const locale = useLocale()
    const supported = useSyncExternalStore(() => () => { }, () => !!engine(), () => false)
    const [listening, setListening] = useState(false)
    const [heard, setHeard] = useState('')
    const [problem, setProblem] = useState<'denied' | 'failed' | null>(null)
    const recognition = useRef<Recognition>(null)
    const send = useRef(onText)
    useEffect(() => { send.current = onText })
    useEffect(() => () => recognition.current?.abort(), [])

    if (!supported) return null

    function start() {
        const r = new (engine()!)()
        r.lang = LANGUAGE[locale]
        r.continuous = true
        r.interimResults = true
        r.onresult = (e) => {
            let waiting = ''
            for (let i = e.resultIndex; i < e.results.length; i++) {
                const said = e.results[i][0].transcript.trim()
                if (e.results[i].isFinal) { if (said) send.current(said) } else waiting += ` ${said}`
            }
            setHeard(waiting.trim())
        }
        r.onerror = (e) => {
            if (e.error !== 'no-speech' && e.error !== 'aborted') setProblem(e.error === 'not-allowed' ? 'denied' : 'failed')
        }
        r.onend = () => { setListening(false); setHeard('') }
        recognition.current = r
        setProblem(null)
        try { r.start(); setListening(true) } catch { setProblem('failed') }
    }

    return (
        <div className='mt-3'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                <button type='button' className={listening ? 'pinkbutton listening' : 'graybutton'} aria-pressed={listening} onClick={() => listening ? recognition.current?.stop() : start()}>
                    <MicIcon /> {listening ? t('stop') : t('start')}
                </button>
                <p className='text-sm text-muted flex-1 min-w-48' role='status'>{problem ? t(problem) : listening ? heard || t('listening') : t('hint')}</p>
            </div>
        </div>
    )
}
