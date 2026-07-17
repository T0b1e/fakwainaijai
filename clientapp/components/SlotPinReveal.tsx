'use client'

import { useEffect, useState } from 'react'

const SPIN_TICK_MS = 55
const STOP_STAGGER_MS = 160
const BASE_STOP_MS = 380

/**
 * Big Kahoot-style reveal of a room PIN: each digit rolls through random
 * values (vertical slot-machine style) and settles left-to-right on the
 * real digit, one after another.
 */
export default function SlotPinReveal({ pin }: { pin: string }) {
  const digits = pin.split('')
  const [display, setDisplay] = useState<string[]>(digits.map(() => ''))
  const [spinning, setSpinning] = useState<boolean[]>(digits.map(() => true))

  useEffect(() => {
    const intervals: ReturnType<typeof setInterval>[] = []
    const timeouts: ReturnType<typeof setTimeout>[] = []

    for (let i = 0; i < digits.length; i++) {
      const interval = setInterval(() => {
        setDisplay(prev => {
          const next = prev.slice()
          next[i] = String(Math.floor(Math.random() * 10))
          return next
        })
      }, SPIN_TICK_MS)
      intervals.push(interval)

      const stopDelay = BASE_STOP_MS + i * STOP_STAGGER_MS
      const timeout = setTimeout(() => {
        clearInterval(interval)
        setDisplay(prev => {
          const next = prev.slice()
          next[i] = digits[i]
          return next
        })
        setSpinning(prev => {
          const next = prev.slice()
          next[i] = false
          return next
        })
      }, stopDelay)
      timeouts.push(timeout)
    }

    return () => {
      intervals.forEach(clearInterval)
      timeouts.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin])

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5 w-full max-w-md mx-auto">
      {display.map((digit, i) => (
        <div
          key={i}
          className={`relative aspect-[4/5] min-w-0 overflow-hidden rounded-2xl border-2 bg-stone-50 dark:bg-stone-950 transition-colors ${spinning[i]
            ? 'border-indigo-400 dark:border-indigo-600'
            : 'border-indigo-500 dark:border-indigo-500'}`}
        >
          <span
            key={`${i}-${digit}-${spinning[i]}`}
            aria-hidden
            className={`absolute inset-0 flex items-center justify-center text-3xl sm:text-4xl font-mono font-black text-stone-800 dark:text-stone-100 ${spinning[i] ? 'animate-slot-cycle' : 'animate-slot-settle'}`}
          >
            {digit}
          </span>
        </div>
      ))}
    </div>
  )
}
