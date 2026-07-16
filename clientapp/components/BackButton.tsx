import Link from 'next/link'

export default function BackButton({ label }: { label: string }) {
  return (
    <Link
      href="/"
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center w-8 h-8 -ml-2 rounded-lg text-stone-400 dark:text-stone-500 hover:text-stone-600 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
    </Link>
  )
}
