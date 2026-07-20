import type { Room, CurrentUser, Member, FileItem, AuthMethod } from './types'

const USER_KEY = 'fwj_user'

export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

const ROOM_NAME_ADJECTIVES = [
  'Cozy', 'Swift', 'Golden', 'Silent', 'Sunny', 'Breezy', 'Calm', 'Lucky',
  'Bright', 'Cheerful', 'Gentle', 'Happy', 'Misty', 'Quiet', 'Rapid', 'Vivid',
]
const ROOM_NAME_NOUNS = [
  'Room', 'Corner', 'Hideout', 'Nook', 'Den', 'Spot', 'Space', 'Lounge',
  'Hub', 'Loft', 'Cabin', 'Bay', 'Haven', 'Nest', 'Studio', 'Vault',
]

/** Default room name when the host leaves it blank, e.g. "Cozy Nook 482" */
export function generateRoomName(): string {
  const adjective = ROOM_NAME_ADJECTIVES[Math.floor(Math.random() * ROOM_NAME_ADJECTIVES.length)]
  const noun = ROOM_NAME_NOUNS[Math.floor(Math.random() * ROOM_NAME_NOUNS.length)]
  const num = Math.floor(100 + Math.random() * 900)
  return `${adjective} ${noun} ${num}`
}

// ─── Current device identity (local only — not a real account) ──────────────

export function getCurrentUser(): CurrentUser | null {
  if (typeof window === 'undefined') return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function saveCurrentUser(user: CurrentUser): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

/** Remembers which room this device is currently in, so the landing page can resume it. Pass null to forget. */
export function setLastRoomPin(pin: string | null): void {
  const user = getCurrentUser()
  if (!user) return
  saveCurrentUser({ ...user, lastRoomPin: pin ?? undefined })
}

// ─── Room API (Supabase-backed via /api/rooms) ───────────────────────────────

interface RoomApiShape {
  room: {
    pin: string
    name: string
    hostId: string
    createdAt: string
    expiresAt: string
    sizeUsed: number
    auth: { method: AuthMethod; question?: string; answer?: string } | null
  }
  members: Member[]
  files: Array<{ id: string; url: string; name: string; type: string; size: number; addedBy: string; addedAt: string }>
}

async function readError(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: string } | null
  return body?.error ?? `request failed (${res.status})`
}

function toRoom(data: RoomApiShape): Room {
  return {
    pin: data.room.pin,
    name: data.room.name,
    createdAt: new Date(data.room.createdAt).getTime(),
    expiresAt: new Date(data.room.expiresAt).getTime(),
    hostId: data.room.hostId,
    members: data.members,
    files: data.files.map((f): FileItem => ({
      id: f.id,
      name: f.name,
      type: f.type,
      size: f.size,
      addedAt: new Date(f.addedAt).getTime(),
      addedBy: f.addedBy,
      storage: 'blob',
      url: f.url,
    })),
    auth: data.room.auth ?? undefined,
    sizeUsed: data.room.sizeUsed,
  }
}

export interface CreateRoomInput {
  pin: string
  hostId: string
  hostName: string
  /** Optional room name — server generates a random one when left blank */
  roomName?: string
  authMethod?: AuthMethod
  authQuestion?: string
  /** Raw, unhashed — hashing happens server-side */
  authAnswer?: string
  turnstileToken: string
}

export async function createRoom(input: CreateRoomInput): Promise<void> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(await readError(res))
}

export interface UpdateRoomAuthInput {
  hostId: string
  /** null clears the room lock */
  authMethod?: AuthMethod | null
  authQuestion?: string
  /** Raw, unhashed — hashing happens server-side */
  authAnswer?: string
}

/** Host-only: set, change, or clear a room's lock after creation */
export async function updateRoomAuth(pin: string, input: UpdateRoomAuthInput): Promise<void> {
  const res = await fetch(`/api/rooms/${pin}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(await readError(res))
}

export async function fetchRoom(pin: string, uid?: string): Promise<Room | null> {
  const qs = uid ? `?uid=${encodeURIComponent(uid)}` : ''
  const res = await fetch(`/api/rooms/${pin}${qs}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(await readError(res))
  return toRoom(await res.json())
}

/** Cheap poll target for the room-expiry badge — skips members/files/signed URLs. */
export async function fetchRoomTimer(pin: string): Promise<{ expiresAt: number; serverNow: number } | null> {
  const res = await fetch(`/api/rooms/${pin}/timer`)
  if (!res.ok) return null
  const data = (await res.json()) as { expiresAt: string; serverNow: string }
  return { expiresAt: new Date(data.expiresAt).getTime(), serverNow: new Date(data.serverNow).getTime() }
}

export async function verifyRoomAnswer(pin: string, answer: string): Promise<boolean> {
  const res = await fetch(`/api/rooms/${pin}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  })
  if (!res.ok) return false
  return ((await res.json()) as { ok?: boolean }).ok === true
}

export async function joinRoom(pin: string, member: { id: string; name: string; turnstileToken: string }): Promise<void> {
  const res = await fetch(`/api/rooms/${pin}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(member),
  })
  if (!res.ok) throw new Error(await readError(res))
}

export interface RoomInvite {
  token: string
  expiresAt: number
}

/** Mints a short-lived, DB-backed invite token for a room (host-only, checked server-side) */
export async function createInvite(pin: string, hostId: string, ttlMinutes?: number): Promise<RoomInvite> {
  const res = await fetch(`/api/rooms/${pin}/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hostId, ttlMinutes }),
  })
  if (!res.ok) throw new Error(await readError(res))
  const data = (await res.json()) as { token: string; expiresAt: string }
  return { token: data.token, expiresAt: new Date(data.expiresAt).getTime() }
}

/** Resolves an invite token to a room pin — null if unknown or expired */
export async function resolveInvite(token: string): Promise<string | null> {
  const res = await fetch(`/api/invite/${token}`)
  if (!res.ok) return null
  const data = (await res.json()) as { pin: string }
  return data.pin
}

export async function removeMember(pin: string, memberId: string): Promise<void> {
  await fetch(`/api/rooms/${pin}/members/${memberId}`, { method: 'DELETE' })
}

export async function closeRoom(pin: string): Promise<void> {
  await fetch(`/api/rooms/${pin}`, { method: 'DELETE' })
}
