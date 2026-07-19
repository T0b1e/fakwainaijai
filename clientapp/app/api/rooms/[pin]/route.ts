import { supabaseAdmin } from '@/lib/supabase/server'
import { STORAGE_BUCKET, FILE_SIGNED_URL_TTL_SECONDS } from '@/lib/quota'
import { hasRoomAccess, isRoomHost } from '@/lib/session'
import { hashAnswer } from '@/lib/auth'
import { hashPin } from '@/lib/pin'
import { isValidPin } from '@/lib/validate'
import { logSecurityEvent } from '@/lib/log'
import type { AuthMethod } from '@/lib/types'

/**
 * GET /api/rooms/:pin → room + members + files, never the lock_hash.
 * Locked rooms only get members/files/file URLs once the caller proves it
 * answered the lock (session cookie from /verify) or claims the host id
 * (?uid=, same client-asserted trust every other room route uses) — see
 * lib/session.ts. Files live in a private bucket, so URLs are short-lived
 * signed links generated fresh on each authorized request.
 */
export async function GET(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const uid = new URL(request.url).searchParams.get('uid')
  const pinHash = await hashPin(pin)

  const { data: room, error } = await supabaseAdmin
    .from('rooms')
    .select('name, auth_method, auth_question, lock_hash, host_id, created_at, expires_at, size_used')
    .eq('pin_hash', pinHash)
    .single()
  if (error || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }

  const locked = !!room.lock_hash && !!room.auth_method
  const authorized = !locked || (await hasRoomAccess(request, pin, room.host_id, uid))

  const roomShape = {
    pin,
    name: room.name,
    hostId: room.host_id,
    createdAt: room.created_at,
    expiresAt: room.expires_at,
    sizeUsed: room.size_used,
    auth: room.auth_method ? {
      method: room.auth_method,
      question: room.auth_question ?? undefined,
      // password hashes never leave the server — other methods store the
      // plain (normalized) answer so the host can reveal it in Settings.
      // Either way, withhold it until the caller is actually authorized.
      answer: authorized && room.auth_method !== 'password' ? room.lock_hash ?? undefined : undefined,
    } : null,
  }

  if (!authorized) {
    return Response.json({ room: roomShape, members: [], files: [] })
  }

  const [{ data: members }, { data: files }] = await Promise.all([
    supabaseAdmin.from('room_members').select('id, name, is_host').eq('room_pin', pinHash),
    supabaseAdmin.from('files').select('id, storage_path, name, type, size, added_by, added_at').eq('room_pin', pinHash),
  ])

  const fileRows = await Promise.all((files ?? []).map(async f => {
    const { data: signed } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(f.storage_path, FILE_SIGNED_URL_TTL_SECONDS, { download: f.name })
    return {
      id: f.id,
      url: signed?.signedUrl ?? '',
      name: f.name, type: f.type, size: f.size, addedBy: f.added_by, addedAt: f.added_at,
    }
  }))

  return Response.json({
    room: roomShape,
    members: (members ?? []).map(m => ({ id: m.id, name: m.name, isHost: m.is_host })),
    files: fileRows,
  })
}

interface UpdateRoomAuthBody {
  hostId: string
  authMethod?: AuthMethod | null
  authQuestion?: string
  authAnswer?: string // raw, not yet hashed — hashing happens here, server-side
}

/** PATCH /api/rooms/:pin → host-only, set/change/clear the room lock after creation */
export async function PATCH(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const body = (await request.json().catch(() => null)) as UpdateRoomAuthBody | null
  if (!body?.hostId) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }
  const pinHash = await hashPin(pin)

  const { data: room, error: roomError } = await supabaseAdmin
    .from('rooms')
    .select('host_id')
    .eq('pin_hash', pinHash)
    .single()
  if (roomError || !room) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  if (room.host_id !== body.hostId) {
    return Response.json({ error: 'only the host can change the room lock' }, { status: 403 })
  }

  if (body.authMethod && !body.authAnswer?.trim()) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  const lockHash = body.authMethod && body.authAnswer
    ? await hashAnswer(body.authMethod, body.authAnswer)
    : null

  const { error: updateError } = await supabaseAdmin
    .from('rooms')
    .update({
      lock_hash: lockHash,
      auth_method: body.authMethod ?? null,
      auth_question: body.authMethod === 'custom' ? body.authQuestion?.trim() ?? null : null,
    })
    .eq('pin_hash', pinHash)
  if (updateError) {
    return Response.json({ error: updateError.message }, { status: 500 })
  }

  return Response.json({ ok: true })
}

/** DELETE /api/rooms/:pin → host-only. Removes storage objects, then the room row (members/files cascade) */
export async function DELETE(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const pinHash = await hashPin(pin)

  const { data: room } = await supabaseAdmin
    .from('rooms')
    .select('host_id')
    .eq('pin_hash', pinHash)
    .single()
  if (!room) {
    return Response.json({ ok: true }) // already gone
  }

  // Real host proof only — the httpOnly cookie set at room creation
  // (docs/SECURITY-VAPT.md 1.1). A client-asserted hostId/uid won't do:
  // host_id is readable by anyone via GET /api/rooms/:pin (1.3).
  if (!(await isRoomHost(request, pin, room.host_id))) {
    await logSecurityEvent({ event: 'room.delete', outcome: 'denied', request, pin })
    return Response.json({ error: 'only the host can close the room' }, { status: 403 })
  }

  const { data: objects } = await supabaseAdmin.storage.from(STORAGE_BUCKET).list(pinHash)
  if (objects?.length) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(objects.map(o => `${pinHash}/${o.name}`))
  }

  const { error } = await supabaseAdmin.from('rooms').delete().eq('pin_hash', pinHash)
  await logSecurityEvent({ event: 'room.delete', outcome: error ? 'error' : 'ok', request, pin })
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
