import { supabaseAdmin } from '@/lib/supabase/server'
import { STORAGE_BUCKET } from '@/lib/quota'
import { hasRoomAccess } from '@/lib/session'
import { hashPin } from '@/lib/pin'
import { isValidPin, isValidId } from '@/lib/validate'

/** DELETE /api/rooms/:pin/files/:fileId?uid= → removes the storage object, row, and refunds the quota */
export async function DELETE(request: Request, { params }: { params: Promise<{ pin: string; fileId: string }> }) {
  const { pin, fileId } = await params
  if (!isValidPin(pin) || !isValidId(fileId)) {
    return Response.json({ ok: true }) // already gone
  }
  const uid = new URL(request.url).searchParams.get('uid')
  const pinHash = await hashPin(pin)

  const { data: room } = await supabaseAdmin
    .from('rooms')
    .select('host_id, auth_method, lock_hash, size_used')
    .eq('pin_hash', pinHash)
    .single()
  if (room) {
    const locked = !!room.lock_hash && !!room.auth_method
    const authorized = !locked || (await hasRoomAccess(request, pin, room.host_id, uid))
    if (!authorized) {
      return Response.json({ error: 'not authorized' }, { status: 403 })
    }
  }

  const { data: file } = await supabaseAdmin
    .from('files')
    .select('storage_path, size')
    .eq('room_pin', pinHash)
    .eq('id', fileId)
    .single()
  if (!file) {
    return Response.json({ ok: true }) // already gone
  }

  await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([file.storage_path])
  await supabaseAdmin.from('files').delete().eq('room_pin', pinHash).eq('id', fileId)

  if (room) {
    await supabaseAdmin
      .from('rooms')
      .update({ size_used: Math.max(0, room.size_used - file.size) })
      .eq('pin_hash', pinHash)
  }

  return Response.json({ ok: true })
}
