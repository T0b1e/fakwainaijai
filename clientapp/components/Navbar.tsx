'use client'

import Link from 'next/link'
import { useLang } from '@/lib/i18n'
import ThemeToggle from '@/components/ThemeToggle'

export default function Navbar() {
  const { lang, setLang, t } = useLang()

  const links = [
    { href: '/helper', label: t.nav.howto },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ]

  return (
    <header className="sticky top-0 z-30 w-full border-b border-stone-200 bg-stone-50/80 backdrop-blur dark:border-stone-800 dark:bg-stone-950/80">
      <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Link href="/" className="text-sm font-bold tracking-tight text-stone-800 dark:text-stone-100">
          ฝาก ไว้ ใน ใจ
        </Link>
        <div className="flex items-center gap-5">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-sm text-stone-500 hover:text-indigo-500 transition-colors dark:text-stone-400 dark:hover:text-indigo-400"
            >
              {label}
            </Link>
          ))}
          <div
            role="group"
            aria-label={t.lang.toggleAria}
            className="flex items-center rounded-full border border-stone-200 bg-white/60 p-0.5 shadow-sm dark:border-stone-700 dark:bg-stone-900/60"
          >
            <button
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-stone-500 hover:text-indigo-500 dark:text-stone-400 dark:hover:text-indigo-400'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang('th')}
              aria-pressed={lang === 'th'}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === 'th'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-stone-500 hover:text-indigo-500 dark:text-stone-400 dark:hover:text-indigo-400'
              }`}
            >
              ไทย
            </button>
          </div>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
