'use client'

import { use, useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Modal from '@/components/Modal'
import { getRoom, saveRoom, deleteRoom, getCurrentUser, generateId } from '@/lib/room'
import { storeFile, loadFile, removeFile, removeFiles } from '@/lib/storage'
import type { Room, Member, FileItem, CurrentUser } from '@/lib/types'

const EXPIRY_MS = 24 * 60 * 60 * 1000

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EXT_COLORS: Record<string, string> = {
  pdf:  'bg-red-100 text-red-600',
  doc:  'bg-blue-100 text-blue-600',
  docx: 'bg-blue-100 text-blue-600',
  xls:  'bg-emerald-100 text-emerald-600',
  xlsx: 'bg-emerald-100 text-emerald-600',
  ppt:  'bg-orange-100 text-orange-600',
  pptx: 'bg-orange-100 text-orange-600',
  zip:  'bg-yellow-100 text-yellow-600',
  rar:  'bg-yellow-100 text-yellow-600',
  mp4:  'bg-purple-100 text-purple-600',
  mp3:  'bg-pink-100 text-pink-600',
  png:  'bg-cyan-100 text-cyan-600',
  jpg:  'bg-cyan-100 text-cyan-600',
  jpeg: 'bg-cyan-100 text-cyan-600',
  gif:  'bg-cyan-100 text-cyan-600',
  svg:  'bg-cyan-100 text-cyan-600',
  ts:   'bg-indigo-100 text-indigo-600',
  tsx:  'bg-indigo-100 text-indigo-600',
  js:   'bg-amber-100 text-amber-600',
  json: 'bg-amber-100 text-amber-600',
}

function getExt(name: string) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

function extColor(name: string) {
  return EXT_COLORS[getExt(name)] ?? 'bg-stone-100 text-stone-500'
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function timeLeft(addedAt: number): string {
  const remaining = EXPIRY_MS - (Date.now() - addedAt)
  if (remaining <= 0) return 'หมดอายุแล้ว'
  const h = Math.floor(remaining / 3_600_000)
  const m = Math.floor((remaining % 3_600_000) / 60_000)
  return h > 0 ? `เหลือ ${h}ช ${m}น` : `เหลือ ${m} นาที`
}

// ─── Avatar colors ────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-600',
  'bg-pink-100 text-pink-600',
  'bg-amber-100 text-amber-600',
  'bg-emerald-100 text-emerald-600',
  'bg-purple-100 text-purple-600',
  'bg-cyan-100 text-cyan-600',
]

function avatarColor(id: string) {
  const n = id.charCodeAt(0) % AVATAR_COLORS.length
  return AVATAR_COLORS[n]
}

// ─── File Card ────────────────────────────────────────────────────────────────

function FileCard({
  file,
  canRemove,
  onRemove,
  onDownload,
}: {
  file: FileItem
  canRemove: boolean
  onRemove: () => void
  onDownload: () => void
}) {
  const ext = getExt(file.name) || '?'
  const color = extColor(file.name)
  const expiring = Date.now() - file.addedAt > EXPIRY_MS * 0.9

  return (
    <div className={`group relative flex flex-col gap-3 rounded-2xl bg-white p-4 transition hover:shadow-md ${expiring ? 'ring-2 ring-amber-300' : 'shadow-sm'}`}>
      <div className={`flex items-center justify-center w-12 h-12 rounded-xl text-sm font-bold uppercase tracking-wide ${color}`}>
        {ext.slice(0, 4)}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-stone-800 truncate" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-stone-400 mt-0.5">{formatSize(file.size)}</p>
        <p className={`text-xs mt-0.5 ${expiring ? 'text-amber-500 font-medium' : 'text-stone-200'}`}>
          {timeLeft(file.addedAt)}
        </p>
      </div>

      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition">
        <button
          onClick={onDownload}
          className="flex-1 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          ดาวน์โหลด
        </button>

        {canRemove && (
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg text-stone-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
            title="ลบไฟล์"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Main Room Page ───────────────────────────────────────────────────────────

export default function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params)
  const router = useRouter()

  const [room, setRoom] = useState<Room | null>(null)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [copied, setCopied] = useState(false)
  const [kickTarget, setKickTarget] = useState<Member | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [uploading, setUploading] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const user = getCurrentUser()
    const r = getRoom(roomId)

    if (!r) { setNotFound(true); return }
    if (!user) { router.replace('/join'); return }

    let activeRoom = r
    const inRoom = r.members.some(m => m.id === user.id)
    if (!inRoom) {
      activeRoom = { ...r, members: [...r.members, { id: user.id, name: user.name, isHost: false }] }
      saveRoom(activeRoom)
    }

    // Purge expired files
    const now = Date.now()
    const expired = activeRoom.files.filter(f => now - f.addedAt > EXPIRY_MS)
    if (expired.length > 0) {
      removeFiles(expired.map(f => f.id))
      activeRoom = { ...activeRoom, files: activeRoom.files.filter(f => now - f.addedAt <= EXPIRY_MS) }
      saveRoom(activeRoom)
    }

    setRoom(activeRoom)
    setCurrentUser(user)
  }, [roomId, router])

  function refresh() {
    const r = getRoom(roomId)
    if (r) setRoom(r)
  }

  const isHost = room?.hostId === currentUser?.id

  function confirmLeave() {
    if (!room || !currentUser) return
    if (isHost) {
      removeFiles(room.files.map(f => f.id))
      deleteRoom(room.pin)
    } else {
      saveRoom({ ...room, members: room.members.filter(m => m.id !== currentUser.id) })
    }
    router.push('/')
  }

  function confirmKick() {
    if (!room || !kickTarget) return
    const updated = { ...room, members: room.members.filter(m => m.id !== kickTarget.id) }
    saveRoom(updated)
    setRoom(updated)
    setKickTarget(null)
  }

  async function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (!room || !currentUser) return
    const picked = Array.from(e.target.files ?? [])
    if (!picked.length) return

    setUploading(true)
    const newFiles: FileItem[] = []

    for (const f of picked) {
      const id = generateId()
      await storeFile(id, await f.arrayBuffer())
      newFiles.push({
        id,
        name: f.name,
        type: f.type || 'application/octet-stream',
        size: f.size,
        addedAt: Date.now(),
        addedBy: currentUser.name,
      })
    }

    const updated = { ...room, files: [...room.files, ...newFiles] }
    saveRoom(updated)
    setRoom(updated)
    setUploading(false)
    e.target.value = ''
  }

  async function handleDownload(file: FileItem) {
    const data = await loadFile(file.id)
    if (!data) { alert('ไม่พบไฟล์ในพื้นที่จัดเก็บ อาจถูกลบไปแล้ว'); return }
    const blob = new Blob([data], { type: file.type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  async function handleRemoveFile(fileId: string) {
    if (!room) return
    await removeFile(fileId)
    const updated = { ...room, files: room.files.filter(f => f.id !== fileId) }
    saveRoom(updated)
    setRoom(updated)
  }

  function copyPin() {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (notFound) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 gap-4">
        <p className="text-stone-400">ไม่พบห้องนี้</p>
        <Link href="/" className="text-sm text-indigo-500 hover:underline">กลับหน้าหลัก</Link>
      </div>
    )
  }

  if (!room || !currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-stone-50">
        <p className="text-stone-300 text-sm">กำลังโหลด...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-stone-50">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 md:px-6 h-14 bg-white border-b border-stone-100 shadow-sm">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* PIN badge */}
          <button
            onClick={copyPin}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 transition-colors"
            title="แตะเพื่อคัดลอกรหัส"
          >
            <span className="font-mono font-bold text-indigo-600 tracking-widest text-sm">{roomId}</span>
            {copied ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="text-emerald-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="text-indigo-300">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
            )}
          </button>

          {isHost && (
            <span className="text-xs font-medium bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full hidden sm:inline">
              โฮสต์
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-400 hidden sm:block truncate max-w-28">{currentUser.name}</span>
          <button
            onClick={() => setLeaveOpen(true)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
            </svg>
            <span className="hidden sm:inline">ออกจากห้อง</span>
          </button>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar – Members (desktop) */}
        <aside className="hidden md:flex flex-col w-52 shrink-0 bg-white border-r border-stone-100 p-4 gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              สมาชิก ({room.members.length})
            </span>
            <button onClick={refresh} className="text-stone-300 hover:text-stone-500 transition-colors" title="รีเฟรช">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>

          <ul className="space-y-1">
            {room.members.map(member => (
              <li key={member.id} className="group flex items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-stone-50 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center uppercase shrink-0 ${avatarColor(member.id)}`}>
                    {member.name[0]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-700 truncate">{member.name}</p>
                    {member.id === currentUser.id && (
                      <p className="text-[10px] text-stone-300">คุณ</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {member.isHost && (
                    <span className="text-amber-400" title="โฮสต์">
                      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    </span>
                  )}
                  {isHost && member.id !== currentUser.id && (
                    <button
                      onClick={() => setKickTarget(member)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-stone-300 hover:text-rose-500 transition"
                      title="เตะออก"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* Main – File Grid */}
        <main className="flex-1 flex flex-col overflow-y-auto p-4 md:p-6 gap-5">

          {/* Mobile members bar */}
          <div className="flex md:hidden gap-2 overflow-x-auto pb-1">
            {room.members.map(member => (
              <div key={member.id} className="flex items-center gap-1.5 shrink-0 rounded-full bg-white border border-stone-100 shadow-sm px-3 py-1.5">
                <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center uppercase ${avatarColor(member.id)}`}>
                  {member.name[0]}
                </span>
                <span className="text-xs text-stone-600 font-medium">
                  {member.name}
                  {member.id === currentUser.id && <span className="text-stone-300 ml-0.5">(คุณ)</span>}
                </span>
                {isHost && member.id !== currentUser.id && (
                  <button onClick={() => setKickTarget(member)} className="text-stone-300 hover:text-rose-500 transition ml-0.5" title="เตะออก">
                    <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Files header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-stone-700">
                ไฟล์ทั้งหมด
                <span className="ml-1.5 text-xs font-normal text-stone-400">({room.files.length} ไฟล์)</span>
              </h2>
              <p className="text-xs text-stone-300 mt-0.5">ไฟล์จะหมดอายุใน 24 ชั่วโมง</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all"
            >
              {uploading ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="animate-spin">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  กำลังอัปโหลด...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  เพิ่มไฟล์
                </>
              )}
            </button>
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileInput} />
          </div>

          {/* Grid */}
          {room.files.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-stone-200 min-h-56 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center text-2xl">
                📂
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-stone-500">แตะเพื่อเพิ่มไฟล์</p>
                <p className="text-xs text-stone-300 mt-0.5">ไฟล์ถูกเก็บในเครื่องและหมดอายุใน 24 ชั่วโมง</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {room.files.map(file => (
                <FileCard
                  key={file.id}
                  file={file}
                  canRemove={isHost || file.addedBy === currentUser.name}
                  onRemove={() => handleRemoveFile(file.id)}
                  onDownload={() => handleDownload(file)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── Leave Modal ────────────────────────────────────────────────────── */}
      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title={isHost ? 'ปิดห้อง?' : 'ออกจากห้อง?'}>
        <p className="text-sm text-stone-500 mb-6">
          {isHost
            ? 'เป็นโฮสต์ การออกจะปิดห้องและลบไฟล์ทั้งหมดออก'
            : `คุณจะออกจากห้อง ${roomId} แต่ยังสามารถกลับมาได้ด้วยรหัสเดิม`}
        </p>
        <div className="flex gap-2 justify-end">
          <button onClick={() => setLeaveOpen(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors">
            ยกเลิก
          </button>
          <button onClick={confirmLeave} className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors">
            {isHost ? 'ปิดห้อง' : 'ออก'}
          </button>
        </div>
      </Modal>

      {/* ── Kick Modal ─────────────────────────────────────────────────────── */}
      <Modal open={!!kickTarget} onClose={() => setKickTarget(null)} title="เตะสมาชิกออก?">
        <p className="text-sm text-stone-500 mb-6">
          ต้องการนำ <strong className="text-stone-800">{kickTarget?.name}</strong> ออกจากห้องใช่ไหม?
        </p>
        <div className="flex gap-2 justify-end">
          <button onClick={() => setKickTarget(null)} className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors">
            ยกเลิก
          </button>
          <button onClick={confirmKick} className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors">
            เตะออก
          </button>
        </div>
      </Modal>
    </div>
  )
}
