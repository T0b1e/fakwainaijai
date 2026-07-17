import type { AuthMethod, RoomAuth } from './types'

/**
 * Room-lock logic. The host picks one method when creating a room;
 * everyone else must answer it before entering. hashAnswer/checkAnswer
 * run server-side (see app/api/rooms routes) — the client only calls
 * normalizeAnswer for input formatting and verifyRoomAnswer (lib/room.ts)
 * to check a guess against the server.
 * All user-facing labels live in lib/i18n.tsx under `auth.methods`.
 */

export interface AuthMethodDef {
  value: AuthMethod
  icon: string
  inputType: 'text' | 'password' | 'date' | 'code'
}

export const AUTH_METHODS: AuthMethodDef[] = [
  { value: 'password', icon: '🔒', inputType: 'password' },
  { value: 'code6', icon: '🔢', inputType: 'code' },
  // { value: 'phrase', icon: '💬', inputType: 'text' },
  // { value: 'birthday', icon: '🎂', inputType: 'date' },
  // { value: 'color', icon: '🎨', inputType: 'text' },
  { value: 'custom', icon: '✍️', inputType: 'text' },
]

/** Passwords are case-sensitive; everything else is trimmed + lowercased */
export function normalizeAnswer(method: AuthMethod, raw: string): string {
  const trimmed = raw.trim()
  return method === 'password' ? trimmed : trimmed.toLowerCase()
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * What gets stored in RoomAuth.answer. Passwords are hashed (one-way) so the
 * host can never look theirs up again — other methods stay plain text
 * because the host is meant to be able to reveal them later.
 */
export async function hashAnswer(method: AuthMethod, raw: string): Promise<string> {
  const normalized = normalizeAnswer(method, raw)
  return method === 'password' ? sha256Hex(normalized) : normalized
}

export async function checkAnswer(auth: RoomAuth, input: string): Promise<boolean> {
  return (await hashAnswer(auth.method, input)) === auth.answer
}

// ─── Per-room "already verified" flag ────────────────────────────────────────

const VERIFIED_KEY = 'fwj_verified'

function getVerified(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const v = JSON.parse(localStorage.getItem(VERIFIED_KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function isVerified(pin: string): boolean {
  return getVerified().includes(pin)
}

export function markVerified(pin: string): void {
  if (typeof window === 'undefined') return
  const v = getVerified()
  if (!v.includes(pin)) {
    v.push(pin)
    localStorage.setItem(VERIFIED_KEY, JSON.stringify(v))
  }
}

export function clearVerified(pin: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(VERIFIED_KEY, JSON.stringify(getVerified().filter(p => p !== pin)))
}
