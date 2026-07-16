'use client'

import { useState } from 'react'
import { useLang } from '@/lib/i18n'

type Status = 'idle' | 'sending' | 'sent' | 'error'

export default function ContactPage() {
  const { t } = useLang()
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setStatus('sending')
    setErrorMsg('')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          message: data.get('message'),
        }),
      })
      const result = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setErrorMsg(result.error || t.contact.sendError)
        setStatus('error')
        return
      }
      setStatus('sent')
      form.reset()
    } catch {
      setErrorMsg(t.contact.sendError)
      setStatus('error')
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center px-4 py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.contact.title}</h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm">
            {t.contact.subtitle}
          </p>
        </div>

        {status === 'sent' ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-5 text-center text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-400">
            {t.contact.sent}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              name="name"
              type="text"
              required
              maxLength={200}
              placeholder={t.contact.namePlaceholder}
              className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
            />
            <input
              name="email"
              type="email"
              required
              maxLength={200}
              placeholder={t.contact.emailPlaceholder}
              className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
            />
            <textarea
              name="message"
              required
              maxLength={5000}
              rows={5}
              placeholder={t.contact.messagePlaceholder}
              className="w-full resize-none rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
            />

            {status === 'error' && (
              <p className="text-sm text-rose-500 text-center">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="flex h-13 w-full items-center justify-center rounded-2xl bg-indigo-500 px-6 text-base font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-600 active:scale-95 transition-all disabled:opacity-60 disabled:active:scale-100 dark:shadow-none"
            >
              {status === 'sending' ? t.contact.sending : t.contact.send}
            </button>
          </form>
        )}

        <div className="pt-2 text-center">
          <a
            href="https://github.com/T0b1e"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-stone-500 hover:text-indigo-500 transition-colors dark:text-stone-400 dark:hover:text-indigo-400"
          >
            GitHub · @T0b1e
          </a>
        </div>
      </div>
    </div>
  )
}
