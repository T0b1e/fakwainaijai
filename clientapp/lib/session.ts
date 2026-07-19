import 'server-only'

/**
 * Signed, HMAC'd proof that a client answered a room's lock — issued as an
 * httpOnly cookie by /api/rooms/:pin/verify and checked by every route that
 * serves member/file data for a locked room. Replaces the old model where
 * the client's own localStorage "verified" flag was trusted unchecked.
 */

const COOKIE_PREFIX = 'fwj_rs_'
const SESSION_TTL_SECONDS = 6 * 60 * 60 // 6h

const HOST_COOKIE_PREFIX = 'fwj_hs_'
const HOST_SESSION_TTL_SECONDS = 24 * 60 * 60 // 24h — matches room lifetime (ROOM_LIFE_MS)

let cachedKey: Promise<CryptoKey> | null = null

function hmacKey(): Promise<CryptoKey> {
  if (!cachedKey) {
    const secret = process.env.ROOM_SESSION_SECRET
    if (!secret) throw new Error('ROOM_SESSION_SECRET is not set')
    cachedKey = crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    )
  }
  return cachedKey
}

function toBase64Url(bytes: ArrayBuffer): string {
  let str = ''
  for (const b of new Uint8Array(bytes)) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(b64url: string): ArrayBuffer {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
  const str = atob(b64)
  return Uint8Array.from(str, c => c.charCodeAt(0)).buffer as ArrayBuffer
}

export async function createRoomSessionToken(pin: string): Promise<string> {
  const expires = Date.now() + SESSION_TTL_SECONDS * 1000
  const payload = `${pin}.${expires}`
  const key = await hmacKey()
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return `${toBase64Url(new TextEncoder().encode(payload).buffer as ArrayBuffer)}.${toBase64Url(sig)}`
}

export async function verifyRoomSessionToken(pin: string, token: string | undefined | null): Promise<boolean> {
  if (!token) return false
  const [payloadB64, sigB64] = token.split('.')
  if (!payloadB64 || !sigB64) return false

  const payload = new TextDecoder().decode(fromBase64Url(payloadB64))
  const [tokenPin, expiresStr] = payload.split('.')
  if (tokenPin !== pin) return false

  const expires = Number(expiresStr)
  if (!Number.isFinite(expires) || Date.now() > expires) return false

  const key = await hmacKey()
  return crypto.subtle.verify('HMAC', key, fromBase64Url(sigB64), new TextEncoder().encode(payload))
}

export function roomSessionCookieName(pin: string): string {
  return `${COOKIE_PREFIX}${pin}`
}

export function roomSessionSetCookie(pin: string, token: string): string {
  return `${roomSessionCookieName(pin)}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`
}

/** Pulls the room's session cookie value out of a request's raw Cookie header. */
export function readRoomSessionCookie(request: Request, pin: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) return null
  const name = roomSessionCookieName(pin)
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim()
  }
  return null
}

/**
 * A request may read a locked room's members/files when: the room isn't
 * locked, the caller proves it answered the lock (session cookie), or the
 * caller claims the room's host id — the same client-asserted host trust
 * every other room route already uses (see app/api/rooms/[pin]/invite).
 */
export async function hasRoomAccess(request: Request, pin: string, hostId: string, claimedUid: string | null): Promise<boolean> {
  if (claimedUid && claimedUid === hostId) return true
  return verifyRoomSessionToken(pin, readRoomSessionCookie(request, pin))
}

/**
 * Real (non-forgeable) proof that this browser is the room's host — issued
 * as an httpOnly cookie by POST /api/rooms at creation time, unlike the
 * client-asserted `hostId`/`uid` used elsewhere (which is readable by
 * anyone via GET /api/rooms/:pin and so proves nothing). Use this for
 * genuinely host-only actions: closing a room, kicking a member.
 */
export async function createHostSessionToken(pin: string, hostId: string): Promise<string> {
  const expires = Date.now() + HOST_SESSION_TTL_SECONDS * 1000
  const payload = `${pin}.${hostId}.${expires}`
  const key = await hmacKey()
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return `${toBase64Url(new TextEncoder().encode(payload).buffer as ArrayBuffer)}.${toBase64Url(sig)}`
}

async function verifyHostSessionToken(pin: string, hostId: string, token: string | undefined | null): Promise<boolean> {
  if (!token) return false
  const [payloadB64, sigB64] = token.split('.')
  if (!payloadB64 || !sigB64) return false

  const payload = new TextDecoder().decode(fromBase64Url(payloadB64))
  const [tokenPin, tokenHostId, expiresStr] = payload.split('.')
  if (tokenPin !== pin || tokenHostId !== hostId) return false

  const expires = Number(expiresStr)
  if (!Number.isFinite(expires) || Date.now() > expires) return false

  const key = await hmacKey()
  return crypto.subtle.verify('HMAC', key, fromBase64Url(sigB64), new TextEncoder().encode(payload))
}

function hostSessionCookieName(pin: string): string {
  return `${HOST_COOKIE_PREFIX}${pin}`
}

export function hostSessionSetCookie(pin: string, token: string): string {
  return `${hostSessionCookieName(pin)}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${HOST_SESSION_TTL_SECONDS}`
}

function readHostSessionCookie(request: Request, pin: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) return null
  const name = hostSessionCookieName(pin)
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim()
  }
  return null
}

/** True only for the browser that created this room — verified via the httpOnly host-session cookie, never a client-asserted id. */
export async function isRoomHost(request: Request, pin: string, hostId: string): Promise<boolean> {
  return verifyHostSessionToken(pin, hostId, readHostSessionCookie(request, pin))
}
