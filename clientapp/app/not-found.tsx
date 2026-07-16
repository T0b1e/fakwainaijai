'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLang } from '@/lib/i18n'

export default function NotFound() {
  const { t } = useLang()

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950 gap-4 px-4 text-center">
      <Image src="/smile.gif" alt="" width={160} height={160} unoptimized className="rounded-2xl" />
      <div>
        <p className="text-lg font-semibold text-stone-700 dark:text-stone-200">{t.notFound.title}</p>
        <p className="text-sm text-stone-400 dark:text-stone-500 mt-1">{t.notFound.subtitle}</p>
      </div>
      <Link href="/" className="text-sm text-indigo-500 dark:text-indigo-400 hover:underline">
        {t.common.backHome}
      </Link>
    </div>
  )
}
