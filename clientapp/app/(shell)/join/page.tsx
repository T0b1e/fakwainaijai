'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { generateId, getRoom, saveRoom, saveCurrentUser } from '@/lib/room'

function PinInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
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
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className="w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 border-stone-200 bg-stone-50 text-stone-800 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 transition"
        />
      ))}
    </div>
  )
}

export default function JoinPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) { setError('กรุณาใส่ชื่อของคุณก่อนนะ'); return }
    if (pin.replace(/\s/g, '').length !== 6) { setError('กรุณาใส่รหัส 6 หลักให้ครบ'); return }

    const room = getRoom(pin.replace(/\s/g, ''))
    if (!room) { setError('ไม่พบห้องนี้ ลองเช็กรหัสอีกครั้งนะ'); return }

    const userId = generateId()
    saveCurrentUser({ id: userId, name: trimmedName })
    saveRoom({
      ...room,
      members: [...room.members, { id: userId, name: trimmedName, isHost: false }],
    })

    router.push(`/${room.pin}`)
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 px-4">
      <div className="w-full max-w-sm">

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-stone-100 p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-stone-800">เข้าร่วมห้อง 🚪</h1>
            <p className="text-sm text-stone-400 font-light">
              ใส่ชื่อและรหัส 6 หลักที่ได้รับมา
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="name" className="block text-sm font-medium text-stone-600">
                ชื่อของคุณ
              </label>
              <input
                id="name"
                type="text"
                autoFocus
                autoComplete="off"
                placeholder="เช่น อาร์ม, มิน, เบส..."
                value={name}
                onChange={e => { setName(e.target.value); setError('') }}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-800 placeholder:text-stone-300 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 transition"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-stone-600">
                รหัสห้อง
              </label>
              <PinInput value={pin} onChange={v => { setPin(v); setError('') }} />
            </div>

            {error && <p className="text-xs text-rose-500">{error}</p>}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-600 active:scale-95 transition-all"
            >
              เข้าร่วมห้อง
            </button>
          </form>
        </div>

        <Link
          href="/"
          className="block text-center mt-4 text-sm text-stone-400 hover:text-stone-600 transition-colors"
        >
          ← กลับหน้าหลัก
        </Link>
      </div>
    </div>
  )
}
