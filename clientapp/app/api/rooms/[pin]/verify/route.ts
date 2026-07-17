import { supabaseAdmin } from '@/lib/supabase/server'
import { checkAnswer } from '@/lib/auth'
import { createRoomSessionToken, roomSessionSetCookie } from '@/lib/session'
import type { RoomAuth } from '@/lib/types'

// TODO: rate-limit attempts per pin (see docs/BUSINESS.md security note) —
// not yet implemented, this only moves the comparison off the client.

/** POST /api/rooms/:pin/verify { answer } → { ok } — the only place a lock answer is checked */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  const body = (await request.json().catch(() => null)) as { answer?: string } | null
  if (!body?.answer) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  const { data: room, error } = await supabaseAdmin
    .from('rooms')
    .select('pin_hash, auth_method')
    .eq('pin', pin)
    .single()
  if (error || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }

  if (!room.pin_hash || !room.auth_method) {
    return Response.json({ ok: true }) // unlocked room
  }

  const auth: RoomAuth = { method: room.auth_method as RoomAuth['method'], answer: room.pin_hash }
  const ok = await checkAnswer(auth, body.answer)
  if (!ok) {
    return Response.json({ ok: false })
  }

  const token = await createRoomSessionToken(pin)
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': roomSessionSetCookie(pin, token) } })
}
