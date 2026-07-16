'use client'

import { useLang } from '@/lib/i18n'

export default function ThemeToggle() {
  const { t } = useLang()

  function toggle() {
    const root = document.documentElement
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    root.setAttribute('data-theme', next)
    try {
      localStorage.setItem('theme', next)
    } catch {}
  }

  return (
    <button
      onClick={toggle}
      aria-label={t.theme.toggleAria}
      title={t.theme.toggleTitle}
      className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-white border border-stone-200 text-stone-500 shadow-md hover:text-indigo-500 active:scale-95 transition-all dark:bg-stone-900 dark:border-stone-700 dark:text-stone-400 dark:hover:text-indigo-400"
    >
      {/* Sun — shown in dark mode (tap to switch to light) */}
      <svg
        className="hidden dark:block"
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v1.5m6.364 1.136l-1.06 1.06M21 12h-1.5m-1.136 6.364l-1.06-1.06M12 19.5V21m-5.303-3.697l-1.061 1.06M4.5 12H3m3.697-5.303l-1.06-1.061M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
        />
      </svg>
      {/* Moon — shown in light mode (tap to switch to dark) */}
      <svg
        className="dark:hidden"
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
        />
      </svg>
    </button>
  )
}
