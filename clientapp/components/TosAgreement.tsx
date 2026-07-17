'use client'

import { useState } from 'react'
import { useLang } from '@/lib/i18n'
import Modal from '@/components/Modal'

export default function TosAgreement({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)

  return (
    <>
      <label className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400">
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 dark:border-stone-600 text-indigo-500 focus:ring-indigo-400"
        />
        <span>
          {t.tos.label}{' '}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2"
          >
            {t.tos.linkText}
          </button>
        </span>
      </label>

      <Modal open={open} onClose={() => setOpen(false)} title={t.tos.title}>
        <ul className="space-y-3 max-h-80 overflow-y-auto pr-1 text-xs text-stone-600 dark:text-stone-300 list-disc pl-4">
          {t.tos.points.map((point, i) => (
            <li key={i}>{point}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-5 w-full h-10 rounded-xl bg-indigo-500 text-sm font-semibold text-white hover:bg-indigo-600 active:scale-95 transition-all"
        >
          {t.tos.close}
        </button>
      </Modal>
    </>
  )
}
