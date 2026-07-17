'use client'

import { useRef } from 'react'

/** 6-box OTP-style input for numeric codes. Keeps a single string value in sync with the caller. */
export default function CodeInput({
  value,
  onChange,
  length = 6,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  length?: number
  autoFocus?: boolean
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  function setDigitAt(index: number, digit: string) {
    const next = digits.slice()
    next[index] = digit
    onChange(next.join('').slice(0, length))
  }

  function handleChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, '')
    if (!cleaned) { setDigitAt(index, ''); return }

    if (cleaned.length > 1) {
      // Pasted or autofilled a full string into one box
      const next = value.split('')
      for (let i = 0; i < cleaned.length && index + i < length; i++) next[index + i] = cleaned[i]
      onChange(next.join('').slice(0, length))
      const lastFilled = Math.min(index + cleaned.length, length) - 1
      inputsRef.current[lastFilled]?.focus()
      return
    }

    setDigitAt(index, cleaned)
    if (index < length - 1) inputsRef.current[index + 1]?.focus()
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
      setDigitAt(index - 1, '')
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handlePaste(index: number, e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    handleChange(index, e.clipboardData.getData('text'))
  }

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full max-w-xs mx-auto">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={el => { inputsRef.current[i] = el }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          autoFocus={autoFocus && i === 0}
          autoComplete="off"
          value={digit}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={e => handlePaste(i, e)}
          className="w-full aspect-[4/5] min-w-0 max-w-12 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-center text-lg sm:text-xl font-mono font-bold text-stone-800 dark:text-stone-100 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition"
        />
      ))}
    </div>
  )
}
