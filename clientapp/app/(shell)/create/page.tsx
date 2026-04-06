'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { generatePin, generateId, saveRoom, saveCurrentUser } from '@/lib/room'

export default function CreatePage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) { setError('กรุณาใส่ชื่อของคุณก่อนนะ'); return }

    const pin = generatePin()
    const userId = generateId()

    saveCurrentUser({ id: userId, name: trimmed })
    saveRoom({
      pin,
      createdAt: Date.now(),
      hostId: userId,
      members: [{ id: userId, name: trimmed, isHost: true }],
      files: [],
    })

    router.push(`/${pin}`)
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 px-4">
      <div className="w-full max-w-sm">

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-stone-100 p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-stone-800">สร้างห้องใหม่ 🏠</h1>
            <p className="text-sm text-stone-400 font-light">
              รหัส 6 หลักจะถูกสร้างให้โดยอัตโนมัติ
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
              {error && <p className="text-xs text-rose-500">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-600 active:scale-95 transition-all"
            >
              สร้างห้อง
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
