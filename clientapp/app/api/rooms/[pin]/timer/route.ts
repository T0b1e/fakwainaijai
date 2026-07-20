import { supabaseAdmin } from '@/lib/supabase/server'
import { hashPin } from '@/lib/pin'
import { isValidPin } from '@/lib/validate'

/**
 * GET /api/rooms/:pin/timer → { expiresAt, serverNow }
 * Lightweight resync target for the room-expiry badge — same `expires_at`
 * the full GET /api/rooms/:pin already exposes (public even when locked),
 * without the members/files/signed-URL cost. `serverNow` lets the client
 * correct for its own clock drift instead of trusting `Date.now()` alone.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const pinHash = await hashPin(pin)

  const { data: room, error } = await supabaseAdmin
    .from('rooms')
    .select('expires_at')
    .eq('pin_hash', pinHash)
    .single()
  if (error || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }

  return Response.json({ expiresAt: room.expires_at, serverNow: new Date().toISOString() })
}
