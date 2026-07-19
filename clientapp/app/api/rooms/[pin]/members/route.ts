import { supabaseAdmin } from '@/lib/supabase/server'
import { hashPin } from '@/lib/pin'
import { isValidPin, isValidId } from '@/lib/validate'
import { verifyTurnstileToken } from '@/lib/turnstile'

interface JoinBody {
  id: string
  name: string
  turnstileToken?: string
}

/** POST /api/rooms/:pin/members → join a room (locked rooms must verify first) */
export async function POST(request: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!isValidPin(pin)) {
    return Response.json({ error: 'room not found' }, { status: 404 })
  }
  const body = (await request.json().catch(() => null)) as JoinBody | null
  if (!body?.id || !isValidId(body.id) || !body.name?.trim()) {
    return Response.json({ error: 'invalid request' }, { status: 400 })
  }

  if (!(await verifyTurnstileToken(body.turnstileToken, request))) {
    return Response.json({ error: 'captcha verification failed' }, { status: 403 })
  }

  const { error } = await supabaseAdmin
    .from('room_members')
    .upsert({ id: body.id, room_pin: await hashPin(pin), name: body.name.trim(), is_host: false }, { onConflict: 'id' })
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
