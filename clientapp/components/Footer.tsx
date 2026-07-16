'use client'

import { useLang } from '@/lib/i18n'

export default function Footer() {
  const { t } = useLang()

  return (
    <footer className="w-full py-6 px-4 text-center text-sm text-stone-400 dark:text-stone-500">
      <p>
        © {new Date().getFullYear()} fakwainaijai · {t.footer.madeBy}{' '}
        <a
          href="https://github.com/T0b1e"
          target="_blank"
          rel="noopener noreferrer"
          className="text-stone-500 dark:text-stone-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
        >
          @T0b1e
        </a>
      </p>
      <p className="mt-1">
        <a
          href="mailto:narongkorn.tob@gmail.com"
          className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
        >
          narongkorn.tob@gmail.com
        </a>
      </p>
    </footer>
  )
}
