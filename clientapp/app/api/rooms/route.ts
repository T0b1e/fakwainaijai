import { supabaseAdmin } from '@/lib/supabase/server'
import { hashAnswer } from '@/lib/auth'
import { generateRoomName } from '@/lib/room'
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
}

/** POST /api/rooms → create a room. The lock answer is hashed/stored server-side only. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as CreateRoomBody | null
  if (!body || !/^\d{6}$/.test(body.pin) || !body.hostId || !body.hostName?.trim()) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  const pinHash = body.authMethod && body.authAnswer
    ? await hashAnswer(body.authMethod, body.authAnswer)
    : null

  const roomName = body.roomName?.trim() || generateRoomName()

  const { error: roomError } = await supabaseAdmin.from('rooms').insert({
    pin: body.pin,
    name: roomName,
    pin_hash: pinHash,
    auth_method: body.authMethod ?? null,
    auth_question: body.authMethod === 'custom' ? body.authQuestion?.trim() ?? null : null,
    host_id: body.hostId,
    expires_at: new Date(Date.now() + ROOM_LIFE_MS).toISOString(),
  })
  if (roomError) {
    return Response.json({ error: roomError.message }, { status: 409 })
  }

  const { error: memberError } = await supabaseAdmin.from('room_members').insert({
    id: body.hostId,
    room_pin: body.pin,
    name: body.hostName.trim(),
    is_host: true,
  })
  if (memberError) {
    await supabaseAdmin.from('rooms').delete().eq('pin', body.pin)
    return Response.json({ error: memberError.message }, { status: 500 })
  }

  return Response.json({ pin: body.pin })
}
