'use client'

import { Suspense, useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { generateId, fetchRoom, joinRoom, getCurrentUser, saveCurrentUser, setLastRoomPin, resolveInvite } from '@/lib/room'
import { isVerified } from '@/lib/auth'
import { useLang } from '@/lib/i18n'
import BackButton from '@/components/BackButton'
import TosAgreement from '@/components/TosAgreement'
import TurnstileWidget from '@/components/TurnstileWidget'

function PinInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  function handleChange(i: number, raw: string) {
    const digit = raw.replace(/\D/g, '').slice(-1)
    const chars = value.padEnd(6, ' ').split('')
    chars[i] = digit || ' '
    const next = chars.join('').trimEnd()
    onChange(next)
    if (digit && i < 5) inputs.current[i + 1]?.focus()
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace') {
      if (value[i]) {
        const chars = value.split('')
        chars[i] = ''
        onChange(chars.join(''))
      } else if (i > 0) {
        inputs.current[i - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && i > 0) {
      inputs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowRight' && i < 5) {
      inputs.current[i + 1]?.focus()
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault()
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    onChange(digits)
    inputs.current[Math.min(digits.length, 5)]?.focus()
  }

  return (
    <div className="flex gap-2 justify-between">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => { inputs.current[i] = el }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          disabled={disabled}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className="w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-100 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition disabled:opacity-60"
        />
      ))}
    </div>
  )
}

function JoinForm() {
  const { t } = useLang()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [pinLocked, setPinLocked] = useState(false)
  const [error, setError] = useState('')
  const [tosAgreed, setTosAgreed] = useState(false)
  const [linkInput, setLinkInput] = useState('')
  const [linkBusy, setLinkBusy] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')

  async function applyInviteParams(params: URLSearchParams) {
    const invite = params.get('invite')
    if (invite) {
      setLinkBusy(true)
      const resolvedPin = await resolveInvite(invite)
      setLinkBusy(false)
      if (resolvedPin) {
        setPin(resolvedPin)
        setPinLocked(true)
        setError('')
        return true
      }
      setError(t.join.inviteExpired)
      return false
    }
    const fromLink = params.get('pin')?.replace(/\D/g, '').slice(0, 6) ?? ''
    if (fromLink) {
      setPin(fromLink)
      setError('')
      return true
    }
    return false
  }

  useEffect(() => {
    applyInviteParams(searchParams)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleLinkSubmit(raw: string) {
    const text = raw.trim()
    if (!text) return
    let params: URLSearchParams
    try {
      params = new URL(text).searchParams
    } catch {
      const digits = text.replace(/\D/g, '').slice(0, 6)
      if (digits.length === 6) {
        setPin(digits)
        setError('')
      } else {
        setError(t.join.inviteExpired)
      }
      return
    }
    const applied = await applyInviteParams(params)
    if (!applied) setError(t.join.inviteExpired)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) { setError(t.create.nameError); return }
    const cleanPin = pin.replace(/\s/g, '')
    if (cleanPin.length !== 6) { setError(t.join.pinIncomplete); return }
    if (!tosAgreed) { setError(t.tos.required); return }
    if (!turnstileToken) { setError(t.create.captchaRequired); return }

    const room = await fetchRoom(cleanPin)
    if (!room) { setError(t.join.roomNotFound); return }

    // Reuse the device's existing identity if it has one (e.g. the host
    // returning to their own room) — only mint a new id for first-time visitors.
    const userId = getCurrentUser()?.id ?? generateId()
    saveCurrentUser({ id: userId, name: trimmedName })

    // Locked rooms: membership is granted once the AuthGate on the room
    // page verifies the answer, not here.
    if (!room.auth || isVerified(room.pin)) {
      await joinRoom(room.pin, { id: userId, name: trimmedName, turnstileToken })
    }

    setLastRoomPin(room.pin)
    router.push(`/${room.pin}`)
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950 px-4">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 p-8 space-y-6">
          <BackButton label={t.common.backHome} />

          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.join.title}</h1>
            <p className="text-sm text-stone-400 dark:text-stone-500 font-light">
              {t.join.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="inviteLink" className="block text-sm font-medium text-stone-600 dark:text-stone-300">
                {t.join.pasteLinkLabel}
              </label>
              <div className="flex gap-2">
                <input
                  id="inviteLink"
                  type="text"
                  autoComplete="off"
                  placeholder={t.join.pasteLinkPlaceholder}
                  value={linkInput}
                  disabled={pinLocked}
                  onChange={e => setLinkInput(e.target.value)}
                  onPaste={e => {
                    const text = e.clipboardData.getData('text')
                    setLinkInput(text)
                    handleLinkSubmit(text)
                  }}
                  className="flex-1 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={pinLocked || linkBusy || !linkInput.trim()}
                  onClick={() => handleLinkSubmit(linkInput)}
                  className="rounded-xl px-4 text-sm font-semibold text-indigo-600 dark:text-indigo-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 active:scale-95 transition-all disabled:opacity-60"
                >
                  {t.join.pasteLinkApply}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="name" className="block text-sm font-medium text-stone-600 dark:text-stone-300">
                {t.create.nameLabel}
              </label>
              <input
                id="name"
                type="text"
                autoFocus
                autoComplete="off"
                placeholder={t.create.namePlaceholder}
                value={name}
                onChange={e => { setName(e.target.value); setError('') }}
                className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-stone-600 dark:text-stone-300">
                {t.join.pinLabel}
              </label>
              <PinInput value={pin} onChange={v => { setPin(v); setError('') }} disabled={pinLocked} />
            </div>

            <TosAgreement checked={tosAgreed} onChange={v => { setTosAgreed(v); setError('') }} />

            <div className="flex justify-center">
              <TurnstileWidget onVerify={setTurnstileToken} onExpire={() => setTurnstileToken('')} />
            </div>

            {error && <p className="text-xs text-rose-500">{error}</p>}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 active:scale-95 transition-all"
            >
              {t.join.submit}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinForm />
    </Suspense>
  )
}
