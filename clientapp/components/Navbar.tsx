'use client'

import Link from 'next/link'
import { useLang } from '@/lib/i18n'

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
          fakwainaijai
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
          <button
            onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
            aria-label={t.lang.toggleAria}
            className="rounded-lg border border-stone-200 dark:border-stone-700 px-2 py-1 text-xs font-semibold text-stone-500 hover:text-indigo-500 hover:border-indigo-300 transition-colors dark:text-stone-400 dark:hover:text-indigo-400 dark:hover:border-indigo-700"
          >
            {lang === 'th' ? 'EN' : 'ไทย'}
          </button>
        </div>
      </nav>
    </header>
  )
}
