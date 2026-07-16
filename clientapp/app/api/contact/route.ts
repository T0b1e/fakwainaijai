import { getCloudflareContext } from '@opennextjs/cloudflare'

const CONTACT_EMAIL = 'narongkorn.tob@gmail.com'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    name?: unknown
    email?: unknown
    message?: unknown
  } | null
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const message = typeof body?.message === 'string' ? body.message.trim() : ''

  if (!name || !email || !message) {
    return Response.json({ error: 'กรอกข้อมูลให้ครบทุกช่อง' }, { status: 400 })
  }
  if (!EMAIL_RE.test(email)) {
    return Response.json({ error: 'อีเมลไม่ถูกต้อง' }, { status: 400 })
  }
  if (name.length > 200 || email.length > 200 || message.length > 5000) {
    return Response.json({ error: 'ข้อความยาวเกินไป' }, { status: 400 })
  }

  const { env } = getCloudflareContext()
  // RESEND_API_KEY is a secret (wrangler secret / .dev.vars), so it is not in the generated CloudflareEnv type
  const apiKey = (env as CloudflareEnv & { RESEND_API_KEY?: string }).RESEND_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'ระบบส่งอีเมลยังไม่พร้อมใช้งาน' }, { status: 500 })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'fakwainaijai <onboarding@resend.dev>',
      to: CONTACT_EMAIL,
      reply_to: email,
      subject: `ข้อความใหม่จาก ${name}`,
      text: `จาก: ${name} <${email}>\n\n${message}`,
    }),
  })

  if (!res.ok) {
    return Response.json({ error: 'ส่งข้อความไม่สำเร็จ กรุณาลองใหม่' }, { status: 502 })
  }

  return Response.json({ ok: true })
}
