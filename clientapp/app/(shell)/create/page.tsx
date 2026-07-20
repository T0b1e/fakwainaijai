'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { generatePin, generateId, createRoom, closeRoom, saveCurrentUser, setLastRoomPin } from '@/lib/room'
import { AUTH_METHODS, markVerified } from '@/lib/auth'
import { useLang } from '@/lib/i18n'
import CodeInput from '@/components/CodeInput'
import BackButton from '@/components/BackButton'
import TosAgreement from '@/components/TosAgreement'
import SlotPinReveal from '@/components/SlotPinReveal'
import TurnstileWidget, { type TurnstileWidgetHandle } from '@/components/TurnstileWidget'
import type { AuthMethod } from '@/lib/types'

const inputClass =
  'w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition'

export default function CreatePage() {
  const { t } = useLang()
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [name, setName] = useState('')
  const [roomName, setRoomName] = useState('')
  const [error, setError] = useState('')
  const [createdPin, setCreatedPin] = useState('')
  const [pinCopied, setPinCopied] = useState(false)
  const [hostId, setHostId] = useState('')
  const [isRegenerating, setIsRegenerating] = useState(false)

  // room-lock config
  const [method, setMethod] = useState<AuthMethod | 'none'>('none')
  const [answer, setAnswer] = useState('')
  const [question, setQuestion] = useState('')
  const [tosAgreed, setTosAgreed] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)

  const selected = method === 'none' ? null : AUTH_METHODS.find(m => m.value === method) ?? null
  const selectedText = selected ? t.auth.methods[selected.value] : null

  function handleNext(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError(t.create.nameError); return }
    setError('')
    setStep(2)
  }

  function pickMethod(value: AuthMethod | 'none') {
    setMethod(value)
    setAnswer('')
    setQuestion('')
    setError('')
  }

  function copyPin() {
    navigator.clipboard.writeText(createdPin).then(() => {
      setPinCopied(true)
      setTimeout(() => setPinCopied(false), 2000)
    })
  }

  function randomCode() {
    setAnswer(Math.floor(100000 + Math.random() * 900000).toString())
    setError('')
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()

    if (!tosAgreed) { setError(t.tos.required); return }
    if (!turnstileToken) { setError(t.create.captchaRequired); return }

    let trimmedAnswer = ''
    if (selected) {
      trimmedAnswer = answer.trim()
      if (!trimmedAnswer) { setError(t.auth.answerMissing); return }
      if (selected.value === 'code6' && !/^\d{6}$/.test(trimmedAnswer)) {
        setError(t.auth.code6Invalid); return
      }
      if (selected.value === 'custom' && !question.trim()) {
        setError(t.auth.questionMissing); return
      }
    }

    const pin = generatePin()
    const userId = generateId()

    try {
      await createRoom({
        pin,
        hostId: userId,
        hostName: name.trim(),
        roomName: roomName.trim() || undefined,
        authMethod: selected?.value,
        authQuestion: selected?.value === 'custom' ? question.trim() : undefined,
        authAnswer: selected ? trimmedAnswer : undefined,
        turnstileToken,
      })
    } catch {
      setError(t.create.createError)
      return
    } finally {
      setTurnstileToken('')
      turnstileRef.current?.reset()
    }

    saveCurrentUser({ id: userId, name: name.trim() })
    markVerified(pin)
    setLastRoomPin(pin)

    setHostId(userId)
    setCreatedPin(pin)
    setStep(3)
  }

  async function regeneratePin() {
    if (isRegenerating) return
    if (!turnstileToken) { setError(t.create.captchaRequired); return }
    setIsRegenerating(true)
    setError('')

    const newPin = generatePin()
    try {
      await closeRoom(createdPin)
      await createRoom({
        pin: newPin,
        hostId,
        hostName: name.trim(),
        roomName: roomName.trim() || undefined,
        authMethod: selected?.value,
        authQuestion: selected?.value === 'custom' ? question.trim() : undefined,
        authAnswer: selected ? answer.trim() : undefined,
        turnstileToken,
      })
      markVerified(newPin)
      setLastRoomPin(newPin)
      setCreatedPin(newPin)
    } catch {
      setError(t.create.createError)
    } finally {
      setTurnstileToken('')
      turnstileRef.current?.reset()
      setIsRegenerating(false)
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-10">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 p-8 space-y-6">

          {step !== 3 && <BackButton label={t.common.backHome} />}

          {/* Step indicator */}
          {step !== 3 && (
            <div className="flex items-center gap-2">
              <span className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 1 ? 'bg-indigo-500' : 'bg-stone-100 dark:bg-stone-800'}`} />
              <span className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-indigo-500' : 'bg-stone-100 dark:bg-stone-800'}`} />
            </div>
          )}

          {step === 3 ? (
            <div className="space-y-6 text-center">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.create.pinRevealTitle}</h1>
                <p className="text-sm text-stone-400 dark:text-stone-500 font-light">
                  {t.create.pinRevealSubtitle}
                </p>
              </div>

              <SlotPinReveal pin={createdPin} />

              <div className="flex justify-center">
                <TurnstileWidget ref={turnstileRef} onVerify={setTurnstileToken} onExpire={() => setTurnstileToken('')} />
              </div>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={copyPin}
                  className="flex items-center gap-1.5 h-8 rounded-full px-4 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors"
                >
                  {pinCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="text-emerald-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                    </svg>
                  )}
                  {pinCopied ? t.create.codeCopied : t.create.copyCode}
                </button>

                <button
                  type="button"
                  onClick={regeneratePin}
                  disabled={isRegenerating}
                  className="flex items-center gap-1.5 h-8 rounded-full px-4 text-xs font-medium text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors disabled:opacity-50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className={isRegenerating ? 'animate-spin' : ''}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M4 9a8 8 0 0114.9-3.5M20 15a8 8 0 01-14.9 3.5" />
                  </svg>
                  {isRegenerating ? t.create.regenerating : t.create.regenerateCode}
                </button>
              </div>

              {error && <p className="text-xs text-rose-500">{error}</p>}

              <button
                type="button"
                onClick={() => router.push(`/${createdPin}`)}
                className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 active:scale-95 transition-all"
              >
                {t.create.enterRoom}
              </button>
            </div>
          ) : step === 1 ? (
            <>
              {/* <div className="space-y-1">
                <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.create.title}</h1>
                <p className="text-sm text-stone-400 dark:text-stone-500 font-light">
                  {t.create.subtitle}
                </p>
              </div> */}

              <form onSubmit={handleNext} className="space-y-5">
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
                    className={inputClass}
                  />
                  {error && <p className="text-xs text-rose-500">{error}</p>}
                </div>

                <div className="space-y-2">
                  <label htmlFor="roomName" className="block text-sm font-medium text-stone-600 dark:text-stone-300">
                    {t.create.roomNameLabel}
                    <span className="ml-1 text-xs font-normal text-stone-400 dark:text-stone-500">
                      {t.create.roomNameOptional}
                    </span>
                  </label>
                  <input
                    id="roomName"
                    type="text"
                    autoComplete="off"
                    placeholder={t.create.roomNamePlaceholder}
                    value={roomName}
                    onChange={e => setRoomName(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 active:scale-95 transition-all"
                >
                  {t.create.next}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{t.auth.setupTitle}</h1>
                <p className="text-sm text-stone-400 dark:text-stone-500 font-light">
                  {t.auth.setupSubtitle}
                </p>
              </div>

              <form onSubmit={handleCreate} className="space-y-5">
                {/* Method picker */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    aria-pressed={method === 'none'}
                    onClick={() => pickMethod('none')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 text-center transition-all ${method === 'none'
                      ? 'border-indigo-500 bg-indigo-500 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 scale-[1.03]'
                      : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-stone-50 dark:hover:bg-stone-800'}`}
                  >
                    <span className="text-lg">🔓</span>
                    <span className="text-[11px] font-medium leading-tight">{t.auth.noLock}</span>
                  </button>
                  {AUTH_METHODS.map(m => (
                    <button
                      key={m.value}
                      type="button"
                      aria-pressed={method === m.value}
                      onClick={() => pickMethod(m.value)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 text-center transition-all ${method === m.value
                        ? 'border-indigo-500 bg-indigo-500 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 scale-[1.03]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-stone-50 dark:hover:bg-stone-800'}`}
                    >
                      <span className="text-lg">{m.icon}</span>
                      <span className="text-[11px] font-medium leading-tight">{t.auth.methods[m.value].label}</span>
                    </button>
                  ))}
                </div>

                {/* Answer config for the chosen method */}
                {selected && selectedText && (
                  <div className="space-y-2 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-stone-400 dark:text-stone-500">{selectedText.hint}</p>
                      {(answer || question) && (
                        <button
                          type="button"
                          onClick={() => { setAnswer(''); setQuestion(''); setError('') }}
                          className="shrink-0 text-xs font-medium text-stone-400 dark:text-stone-500 hover:text-stone-600 dark:hover:text-stone-300 transition-colors"
                        >
                          {t.auth.clear}
                        </button>
                      )}
                    </div>

                    {selected.value === 'custom' && (
                      <input
                        type="text"
                        placeholder={t.auth.questionPlaceholder}
                        value={question}
                        onChange={e => { setQuestion(e.target.value); setError('') }}
                        className={inputClass}
                      />
                    )}

                    {selected.inputType === 'code' ? (
                      <div className="flex flex-col items-center gap-3">
                        <CodeInput
                          value={answer}
                          onChange={v => { setAnswer(v); setError('') }}
                        />
                        <button
                          type="button"
                          onClick={randomCode}
                          className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors"
                        >
                          {t.auth.random}
                        </button>
                      </div>
                    ) : (
                      <input
                        type={selected.inputType}
                        placeholder={selectedText.placeholder}
                        value={answer}
                        onChange={e => { setAnswer(e.target.value); setError('') }}
                        className={inputClass}
                      />
                    )}

                    {selected.value === 'password' && (
                      <p className="text-xs text-amber-500 dark:text-amber-400">
                        ⚠️ {t.auth.passwordRememberHint}
                      </p>
                    )}
                  </div>
                )}

                <TosAgreement checked={tosAgreed} onChange={v => { setTosAgreed(v); setError('') }} />

                <div className="flex justify-center">
                  <TurnstileWidget ref={turnstileRef} onVerify={setTurnstileToken} onExpire={() => setTurnstileToken('')} />
                </div>

                {error && <p className="text-xs text-rose-500">{error}</p>}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError('') }}
                    className="h-12 px-4 rounded-xl text-sm font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    {t.create.back}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 active:scale-95 transition-all"
                  >
                    {t.create.submit}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
