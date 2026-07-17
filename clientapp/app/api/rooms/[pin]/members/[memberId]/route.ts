import { supabaseAdmin } from '@/lib/supabase/server'

/** DELETE /api/rooms/:pin/members/:memberId → leave, or host kicking a member */
export async function DELETE(_request: Request, { params }: { params: Promise<{ pin: string; memberId: string }> }) {
  const { pin, memberId } = await params
  const { error } = await supabaseAdmin
    .from('room_members')
    .delete()
    .eq('room_pin', pin)
    .eq('id', memberId)
  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
  return Response.json({ ok: true })
}
