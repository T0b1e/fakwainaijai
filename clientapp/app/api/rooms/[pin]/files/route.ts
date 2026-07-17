import { supabaseAdmin } from '@/lib/supabase/server'
import { FILE_SIZE_LIMIT_BYTES, FREE_ROOM_QUOTA_BYTES, STORAGE_BUCKET } from '@/lib/quota'

/**
 * POST /api/rooms/:pin/files — multipart upload (fields: file, id, addedBy).
 * Quota is re-checked here so a lying/stale client can't push a room past its cap.
 */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  const id = form?.get('id')
  const addedBy = form?.get('addedBy')
  if (!(file instanceof File) || typeof id !== 'string' || typeof addedBy !== 'string') {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  if (file.size > FILE_SIZE_LIMIT_BYTES) {
    return Response.json({ error: 'file too large' }, { status: 413 })
  }

  const { data: room, error: roomError } = await supabaseAdmin
    .from('rooms')
    .select('size_used')
    .eq('pin', pin)
    .single()
  if (roomError || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  if (room.size_used + file.size > FREE_ROOM_QUOTA_BYTES) {
    return Response.json({ error: 'quota exceeded' }, { status: 413 })
  }

  const path = `${pin}/${id}-${file.name}`
  const { error: uploadError } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .upload(path, await file.arrayBuffer(), { contentType: file.type || 'application/octet-stream' })
  if (uploadError) {
    return Response.json({ error: uploadError.message }, { status: 502 })
  }

  const { error: insertError } = await supabaseAdmin.from('files').insert({
    id,
    room_pin: pin,
    storage_path: path,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    added_by: addedBy,
  })
  if (insertError) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([path])
    return Response.json({ error: insertError.message }, { status: 500 })
  }

  await supabaseAdmin.from('rooms').update({ size_used: room.size_used + file.size }).eq('pin', pin)

  const { data: pub } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return Response.json({ id, name: file.name, type: file.type, size: file.size, url: pub.publicUrl })
}
