import { supabaseAdmin } from '@/lib/supabase/server'
import { STORAGE_BUCKET } from '@/lib/quota'

/** DELETE /api/rooms/:pin/files/:fileId → removes the storage object, row, and refunds the quota */
export async function DELETE(_request: Request, { params }: { params: Promise<{ pin: string; fileId: string }> }) {
  const { pin, fileId } = await params

  const { data: file } = await supabaseAdmin
    .from('files')
    .select('storage_path, size')
    .eq('room_pin', pin)
    .eq('id', fileId)
    .single()
  if (!file) {
    return Response.json({ ok: true }) // already gone
  }

  await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([file.storage_path])
  await supabaseAdmin.from('files').delete().eq('room_pin', pin).eq('id', fileId)

  const { data: room } = await supabaseAdmin.from('rooms').select('size_used').eq('pin', pin).single()
  if (room) {
    await supabaseAdmin
      .from('rooms')
      .update({ size_used: Math.max(0, room.size_used - file.size) })
      .eq('pin', pin)
  }

  return Response.json({ ok: true })
}
