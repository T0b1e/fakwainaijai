import { supabaseAdmin } from '@/lib/supabase/server'
import { hashAnswer } from '@/lib/auth'
import { hashPin } from '@/lib/pin'
import { generateRoomName } from '@/lib/room'
import { createHostSessionToken, hostSessionSetCookie } from '@/lib/session'
import { isValidPin, isValidId } from '@/lib/validate'
import { checkRateLimit } from '@/lib/ratelimit'
import { hashIp } from '@/lib/log'
import { verifyTurnstileToken } from '@/lib/turnstile'
import type { AuthMethod } from '@/lib/types'

const ROOM_LIFE_MS = 24 * 60 * 60 * 1000

interface CreateRoomBody {
  pin: string
  hostId: string
  hostName: string
  /** Optional — a random name is generated server-side when left blank */
  roomName?: string
  authMethod?: AuthMethod
  authQuestion?: string
  authAnswer?: string // raw, not yet hashed — hashing happens here, server-side
  turnstileToken?: string
}

/** POST /api/rooms → create a room. The lock answer is hashed/stored server-side only. */
export async function POST(request: Request) {
  // Per-ip cap on room creation (docs/SECURITY-VAPT.md 6.1) — bounds mass
  // room + 50MB-upload storage/cost exhaustion from a single source.
  if (!(await checkRateLimit('ROOM_CREATE_LIMITER', request))) {
    return Response.json({ error: 'too many rooms created, try again later' }, { status: 429 })
  }

  const body = (await request.json().catch(() => null)) as CreateRoomBody | null
  if (!body || !isValidPin(body.pin) || !body.hostId || !isValidId(body.hostId) || !body.hostName?.trim()) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  if (!(await verifyTurnstileToken(body.turnstileToken, request))) {
    return Response.json({ error: 'captcha verification failed' }, { status: 403 })
  }

  // One active room per ip (docs/SECURITY-VAPT.md 6.1, docs/BUSINESS.md risk #2) —
  // free-tier abuse guard against mass room creation from a single source.
  // Keyed on the same hashed-IP fingerprint used in security logs, never the raw address.
  const ipHash = await hashIp(request)
  const { count: activeRoomCount } = await supabaseAdmin
    .from('rooms')
    .select('pin_hash', { count: 'exact', head: true })
    .eq('creator_ip', ipHash)
    .gt('expires_at', new Date().toISOString())
  if (activeRoomCount && activeRoomCount > 0) {
    return Response.json({ error: 'you already have an active room, wait for it to expire or delete it first' }, { status: 429 })
  }

  const pinHash = await hashPin(body.pin)
  const lockHash = body.authMethod && body.authAnswer
    ? await hashAnswer(body.authMethod, body.authAnswer)
    : null

  const roomName = body.roomName?.trim() || generateRoomName()

  const { error: roomError } = await supabaseAdmin.from('rooms').insert({
    pin_hash: pinHash,
    name: roomName,
    lock_hash: lockHash,
    auth_method: body.authMethod ?? null,
    auth_question: body.authMethod === 'custom' ? body.authQuestion?.trim() ?? null : null,
    host_id: body.hostId,
    creator_ip: ipHash,
    expires_at: new Date(Date.now() + ROOM_LIFE_MS).toISOString(),
  })
  if (roomError) {
    return Response.json({ error: roomError.message }, { status: 409 })
  }

  const { error: memberError } = await supabaseAdmin.from('room_members').insert({
    id: body.hostId,
    room_pin: pinHash,
    name: body.hostName.trim(),
    is_host: true,
  })
  if (memberError) {
    await supabaseAdmin.from('rooms').delete().eq('pin_hash', pinHash)
    return Response.json({ error: memberError.message }, { status: 500 })
  }

  const hostToken = await createHostSessionToken(body.pin, body.hostId)
  return Response.json({ pin: body.pin }, { headers: { 'Set-Cookie': hostSessionSetCookie(body.pin, hostToken) } })
}
