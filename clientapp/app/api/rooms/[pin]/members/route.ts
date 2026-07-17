import { supabaseAdmin } from '@/lib/supabase/server'

interface JoinBody {
  id: string
  name: string
}

/** POST /api/rooms/:pin/members → join a room (locked rooms must verify first) */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  const body = (await request.json().catch(() => null)) as JoinBody | null
  if (!body?.id || !body.name?.trim()) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('room_members')
    .upsert({ id: body.id, room_pin: pin, name: body.name.trim(), is_host: false }, { onConflict: 'id' })
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
