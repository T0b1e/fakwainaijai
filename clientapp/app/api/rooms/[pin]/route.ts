import { supabaseAdmin } from '@/lib/supabase/server'
import { STORAGE_BUCKET } from '@/lib/quota'

/** GET /api/rooms/:pin → room + members + files, never the pin_hash */
export async function GET(_request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params

  const { data: room, error } = await supabaseAdmin
    .from('rooms')
    .select('pin, auth_method, auth_question, pin_hash, host_id, created_at, expires_at, size_used')
    .eq('pin', pin)
    .single()
  if (error || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }

  const [{ data: members }, { data: files }] = await Promise.all([
    supabaseAdmin.from('room_members').select('id, name, is_host').eq('room_pin', pin),
    supabaseAdmin.from('files').select('id, storage_path, name, type, size, added_by, added_at').eq('room_pin', pin),
  ])

  return Response.json({
    room: {
      pin: room.pin,
      hostId: room.host_id,
      createdAt: room.created_at,
      expiresAt: room.expires_at,
      sizeUsed: room.size_used,
      auth: room.auth_method ? {
        method: room.auth_method,
        question: room.auth_question ?? undefined,
        // password hashes never leave the server — other methods store the
        // plain (normalized) answer so the host can reveal it in Settings
        answer: room.auth_method !== 'password' ? room.pin_hash ?? undefined : undefined,
      } : null,
    },
    members: (members ?? []).map(m => ({ id: m.id, name: m.name, isHost: m.is_host })),
    files: (files ?? []).map(f => ({
      id: f.id,
      url: supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(f.storage_path).data.publicUrl,
      name: f.name, type: f.type, size: f.size, addedBy: f.added_by, addedAt: f.added_at,
    })),
  })
}

/** DELETE /api/rooms/:pin → removes storage objects, then the room row (members/files cascade) */
export async function DELETE(_request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params

  const { data: objects } = await supabaseAdmin.storage.from(STORAGE_BUCKET).list(pin)
  if (objects?.length) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(objects.map(o => `${pin}/${o.name}`))
  }

  const { error } = await supabaseAdmin.from('rooms').delete().eq('pin', pin)
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
