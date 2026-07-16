'use client'

import { useLang } from '@/lib/i18n'

export default function AboutPage() {
  const { t } = useLang()

  return (
    <div className="flex flex-col flex-1 items-center px-4 py-16">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-indigo-100 dark:bg-indigo-500/10 text-3xl mb-2">
          📁
        </div>
        <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.about.title}</h1>
        <p className="text-stone-500 dark:text-stone-400 text-sm leading-relaxed text-left">
          {t.about.p1}
        </p>
        <p className="text-stone-500 dark:text-stone-400 text-sm leading-relaxed text-left">
          {t.about.p2}
        </p>
      </div>
    </div>
  )
}
