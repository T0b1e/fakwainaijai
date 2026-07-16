import { del } from '@vercel/blob'
import { getBlobConfig } from '@/lib/blob-server'

/** POST /api/blob/delete { urls: string[] } → removes blobs from the store */
export async function POST(request: Request) {
  const { token } = getBlobConfig()
  if (!token) {
    return Response.json({ error: 'พื้นที่คลาวด์ยังไม่ถูกตั้งค่า' }, { status: 503 })
  }

  const body = (await request.json().catch(() => null)) as { urls?: unknown } | null
  const urls = body?.urls
  if (!Array.isArray(urls) || urls.length === 0 || !urls.every(u => typeof u === 'string')) {
    return Response.json({ error: 'คำขอไม่ถูกต้อง' }, { status: 400 })
  }
  if (urls.length > 100) {
    return Response.json({ error: 'ลบได้ครั้งละไม่เกิน 100 ไฟล์' }, { status: 400 })
  }

  try {
    await del(urls, { token })
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'ลบไฟล์ไม่สำเร็จ' }, { status: 502 })
  }
}
