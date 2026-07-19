import { supabaseAdmin } from '@/lib/supabase/server'
import { hashPin } from '@/lib/pin'
import { hasRoomAccess, isRoomHost } from '@/lib/session'
import { isValidPin, isValidId } from '@/lib/validate'
import { logSecurityEvent } from '@/lib/log'

/**
 * DELETE /api/rooms/:pin/members/:memberId → leave, or host kicking a member.
 *
 * Removing the host's own row requires real host proof (the httpOnly
 * host-session cookie, docs/SECURITY-VAPT.md 1.2) — a client-asserted
 * hostId/uid won't do, since host_id leaks to any caller via
 * GET /api/rooms/:pin (1.3). Removing a non-host member from a locked room
 * still requires proof the caller answered the lock; unlocked rooms stay
 * open to any PIN-holder, matching every other unlocked-room route.
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ pin: string; memberId: string }> }) {
  const { pin, memberId } = await params
  if (!isValidPin(pin) || !isValidId(memberId)) {
    return Response.json({ ok: true })
  }
  const pinHash = await hashPin(pin)

  const { data: room } = await supabaseAdmin
    .from('rooms')
    .select('host_id, auth_method, lock_hash')
    .eq('pin_hash', pinHash)
    .single()
  if (!room) {
    return Response.json({ ok: true }) // already gone
  }

  const { data: member } = await supabaseAdmin
    .from('room_members')
    .select('is_host')
    .eq('room_pin', pinHash)
    .eq('id', memberId)
    .single()
  if (!member) {
    return Response.json({ ok: true }) // already gone
  }

  if (!(await isRoomHost(request, pin, room.host_id))) {
    if (member.is_host) {
      await logSecurityEvent({ event: 'member.kick', outcome: 'denied', request, pin, details: { memberId } })
      return Response.json({ error: 'not authorized' }, { status: 403 })
    }
    const locked = !!room.lock_hash && !!room.auth_method
    if (locked && !(await hasRoomAccess(request, pin, room.host_id, null))) {
      await logSecurityEvent({ event: 'member.kick', outcome: 'denied', request, pin, details: { memberId } })
      return Response.json({ error: 'not authorized' }, { status: 403 })
    }
  }

  const { error } = await supabaseAdmin
    .from('room_members')
    .delete()
    .eq('room_pin', pinHash)
    .eq('id', memberId)
  // memberId is a client-generated, non-secret id (see lib/room.ts
  // generateId) — safe to log as-is.
  await logSecurityEvent({ event: 'member.kick', outcome: error ? 'error' : 'ok', request, pin, details: { memberId } })
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
