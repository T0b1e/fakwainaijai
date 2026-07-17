'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLang } from '@/lib/i18n'

const EMAIL = 'you@email.com'
const PASSWORD_LEN = 8
const TYPE_MS = 70
const HOLD_MS = 2600
const WARNING_MS = 2200

type Phase = 'login' | 'inbox' | 'warning'

function LoginForm({ onDone }: { onDone: () => void }) {
  const [emailChars, setEmailChars] = useState(0)
  const [pwChars, setPwChars] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timers: ReturnType<typeof setTimeout>[] = []

    // type the email one character at a time
    for (let i = 1; i <= EMAIL.length; i++) {
      timers.push(
        setTimeout(() => {
          if (!cancelled) setEmailChars(i)
        }, i * TYPE_MS)
      )
    }
    const emailDoneAt = EMAIL.length * TYPE_MS

    // then type the password
    for (let i = 1; i <= PASSWORD_LEN; i++) {
      timers.push(
        setTimeout(() => {
          if (!cancelled) setPwChars(i)
        }, emailDoneAt + 300 + i * TYPE_MS)
      )
    }
    const pwDoneAt = emailDoneAt + 300 + PASSWORD_LEN * TYPE_MS

    // press submit, then hand off
    timers.push(
      setTimeout(() => {
        if (!cancelled) setSubmitting(true)
      }, pwDoneAt + 250)
    )
    timers.push(
      setTimeout(() => {
        if (!cancelled) onDone()
      }, pwDoneAt + 850)
    )

    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex w-full flex-col gap-1.5 px-3"
    >
      <div className="flex items-center gap-1 rounded-sm border border-stone-200 bg-stone-50 px-1.5 py-1">
        <span className="text-[9px] text-stone-400">@</span>
        <span className="flex-1 truncate text-left font-mono text-[9px] text-stone-700">
          {EMAIL.slice(0, emailChars)}
          {emailChars < EMAIL.length && (
            <span className="animate-pulse text-indigo-500">|</span>
          )}
        </span>
      </div>
      <div className="flex items-center gap-1 rounded-sm border border-stone-200 bg-stone-50 px-1.5 py-1">
        <span className="text-[9px] text-stone-400">🔑</span>
        <span className="flex-1 truncate text-left font-mono text-[9px] text-stone-700">
          {'•'.repeat(pwChars)}
          {emailChars >= EMAIL.length && pwChars < PASSWORD_LEN && (
            <span className="animate-pulse text-indigo-500">|</span>
          )}
        </span>
      </div>
      <motion.div
        animate={submitting ? { scale: [1, 0.94, 1] } : {}}
        transition={{ duration: 0.3 }}
        className="mt-0.5 rounded-sm bg-indigo-500 py-1 text-center text-[9px] font-medium text-white"
      >
        {submitting ? '···' : 'Login'}
      </motion.div>
    </motion.div>
  )
}

function InboxList({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = setTimeout(onDone, HOLD_MS)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex w-full flex-col gap-1 px-2.5"
    >
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12, duration: 0.25 }}
          className="flex items-center gap-1.5 rounded-sm bg-stone-50 px-1.5 py-1"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-400" />
          <span className="flex-1 space-y-0.5">
            <span className="block h-1 w-3/4 rounded-full bg-stone-300" />
            <span className="block h-1 w-1/2 rounded-full bg-stone-200" />
          </span>
          {i === 0 && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />}
        </motion.div>
      ))}
    </motion.div>
  )
}

export function MonitorScene() {
  const { t } = useLang()
  const [phase, setPhase] = useState<Phase>('login')
  const [cycle, setCycle] = useState(0)

  useEffect(() => {
    if (phase !== 'warning') return
    const id = setTimeout(() => {
      setCycle((c) => c + 1)
      setPhase('login')
    }, WARNING_MS)
    return () => clearTimeout(id)
  }, [phase])

  const isWarning = phase === 'warning'

  const statusLabel =
    phase === 'login'
      ? t.home.monitorLoginText
      : phase === 'inbox'
        ? t.home.monitorLoggedInText
        : t.home.monitorForgotText

  return (
    <div className="mx-auto w-full select-none">
      {/* Monitor bezel */}
      <div
        className={`relative rounded-2xl border-4 p-2 shadow-lg transition-colors duration-500 ${
          isWarning
            ? 'border-red-400/70 dark:border-red-500/70'
            : 'border-stone-300 dark:border-stone-700'
        }`}
      >
        {isWarning && (
          <motion.div
            className="absolute -inset-1 rounded-3xl bg-red-400/30 blur-md"
            animate={{ opacity: [0.2, 0.6, 0.2] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Screen */}
        <div className="relative aspect-[4/3.4] overflow-hidden rounded-lg bg-white">
          {/* window chrome */}
          <div className="flex items-center gap-1 border-b border-stone-200 bg-stone-100 px-2 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="ml-1 truncate text-[9px] text-stone-400">mail.example.com</span>
          </div>

          {/* content */}
          <div className="flex h-[calc(100%-1.25rem)] flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              {phase === 'login' && (
                <LoginForm key={`login-${cycle}`} onDone={() => setPhase('inbox')} />
              )}
              {phase === 'inbox' && (
                <InboxList key={`inbox-${cycle}`} onDone={() => setPhase('warning')} />
              )}
              {phase === 'warning' && (
                <motion.div
                  key={`warning-${cycle}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex flex-col items-center gap-1.5 px-3 text-center"
                >
                  <span className="text-xl leading-none">🚶</span>
                  <span className="text-xl leading-none">⚠️</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isWarning && (
            <motion.span
              className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-red-400"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>
      </div>

      {/* Stand */}
      <div className="mx-auto h-3 w-6 bg-stone-300 dark:bg-stone-700" />
      <div className="mx-auto h-1.5 w-16 rounded-full bg-stone-300 dark:bg-stone-700" />

      <p
        className={`mt-2 text-center text-[11px] font-medium leading-tight transition-colors duration-300 ${
          isWarning ? 'text-red-500 dark:text-red-400' : 'text-stone-500 dark:text-stone-400'
        }`}
      >
        {statusLabel}
      </p>
    </div>
  )
}
