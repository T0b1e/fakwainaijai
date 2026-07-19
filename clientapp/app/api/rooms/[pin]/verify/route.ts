import { supabaseAdmin } from '@/lib/supabase/server'
import { checkAnswer } from '@/lib/auth'
import { createRoomSessionToken, roomSessionSetCookie } from '@/lib/session'
import { hashPin } from '@/lib/pin'
import { isValidPin } from '@/lib/validate'
import { logSecurityEvent } from '@/lib/log'
import { checkRateLimit } from '@/lib/ratelimit'
import type { RoomAuth } from '@/lib/types'

/** POST /api/rooms/:pin/verify { answer } → { ok } — the only place a lock answer is checked */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const body = (await request.json().catch(() => null)) as { answer?: string } | null
  if (!body?.answer) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  // Keyed per ip+pin (docs/SECURITY-VAPT.md 2.1/2.2): caps lock-answer
  // brute force against a single room without letting one noisy pin
  // exhaust a shared per-ip budget for everyone else guessing their own room.
  // Two layers: a short 10s cool-down stops a script hammering guesses
  // before it ever reaches the sustained 60s cap.
  if (!(await checkRateLimit('VERIFY_COOLDOWN_LIMITER', request, pin))) {
    await logSecurityEvent({ event: 'verify.attempt', outcome: 'denied', request, pin, details: { reason: 'cooldown' } })
    return Response.json({ error: 'too many attempts, please wait a moment and try again' }, { status: 429, headers: { 'Retry-After': '10' } })
  }
  if (!(await checkRateLimit('VERIFY_LIMITER', request, pin))) {
    await logSecurityEvent({ event: 'verify.attempt', outcome: 'denied', request, pin, details: { reason: 'rate_limited' } })
    return Response.json({ error: 'too many attempts, try again later' }, { status: 429, headers: { 'Retry-After': '60' } })
  }

  const { data: room, error } = await supabaseAdmin
    .from('rooms')
    .select('lock_hash, auth_method')
    .eq('pin_hash', await hashPin(pin))
    .single()
  if (error || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }

  if (!room.lock_hash || !room.auth_method) {
    return Response.json({ ok: true }) // unlocked room
  }

  const auth: RoomAuth = { method: room.auth_method as RoomAuth['method'], answer: room.lock_hash }
  const ok = await checkAnswer(auth, body.answer)
  // Audit trail for brute-force detection (docs/SECURITY-VAPT.md 2.1/2.2) —
  // never the answer itself, just outcome + hashed pin/ip so repeat guesses
  // against one room, or one source, are visible without logging secrets.
  await logSecurityEvent({ event: 'verify.attempt', outcome: ok ? 'ok' : 'denied', request, pin })
  if (!ok) {
    return Response.json({ ok: false })
  }

  const token = await createRoomSessionToken(pin)
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': roomSessionSetCookie(pin, token) } })
}
