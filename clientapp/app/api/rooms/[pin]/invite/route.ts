import { supabaseAdmin } from '@/lib/supabase/server'

const DEFAULT_TTL_MS = 30 * 60 * 1000 // 30 min
const MAX_TTL_MS = 24 * 60 * 60 * 1000 // never outlive a room

interface CreateInviteBody {
  hostId: string
  ttlMinutes?: number
}

/** POST /api/rooms/:pin/invite { hostId, ttlMinutes? } → { token, expiresAt } — host-only, mints a short-lived join link */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  const body = (await request.json().catch(() => null)) as CreateInviteBody | null
  if (!body?.hostId) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  const { data: room, error: roomError } = await supabaseAdmin
    .from('rooms')
    .select('host_id, expires_at')
    .eq('pin', pin)
    .single()
  if (roomError || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  if (room.host_id !== body.hostId) {
    return Response.json({ error: 'only the host can create invite links' }, { status: 403 })
  }

  const requestedMs = body.ttlMinutes ? body.ttlMinutes * 60 * 1000 : DEFAULT_TTL_MS
  const ttlMs = Math.min(requestedMs, MAX_TTL_MS)
  const expiresAt = new Date(Math.min(Date.now() + ttlMs, new Date(room.expires_at).getTime()))

  const token = crypto.randomUUID().replace(/-/g, '')

  const { error: insertError } = await supabaseAdmin.from('room_invites').insert({
    token,
    room_pin: pin,
    created_by: body.hostId,
    expires_at: expiresAt.toISOString(),
  })
  if (insertError) {
    return Response.json({ error: insertError.message }, { status: 500 })
  }

  return Response.json({ token, expiresAt: expiresAt.toISOString() })
}
