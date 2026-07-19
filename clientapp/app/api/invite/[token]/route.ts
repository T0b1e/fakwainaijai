import { supabaseAdmin } from '@/lib/supabase/server'
import { isValidInviteToken } from '@/lib/validate'

/** GET /api/invite/:token → { pin } if the link is still valid, 404/410 otherwise */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!isValidInviteToken(token)) {
    return Response.json({ error: 'invite not found' }, { status: 404 })
  }

  const { data: invite, error } = await supabaseAdmin
    .from('room_invites')
    .select('pin, expires_at')
    .eq('token', token)
    .single()
  if (error || !invite) {
    return Response.json({ error: 'invite not found' }, { status: 404 })
  }

  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    return Response.json({ error: 'invite expired' }, { status: 410 })
  }

  return Response.json({ pin: invite.pin })
}
