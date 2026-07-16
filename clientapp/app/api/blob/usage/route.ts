import { getBlobConfig, getUsedBytes } from '@/lib/blob-server'

/** GET /api/blob/usage → { enabled, used, limit, available } */
export async function GET() {
  const { token, quotaBytes } = getBlobConfig()

  if (!token) {
    return Response.json({ enabled: false, used: 0, limit: quotaBytes, available: 0 })
  }

  try {
    const used = await getUsedBytes(token)
    return Response.json({
      enabled: true,
      used,
      limit: quotaBytes,
      available: Math.max(0, quotaBytes - used),
    })
  } catch {
    return Response.json({ error: 'ตรวจสอบพื้นที่คลาวด์ไม่สำเร็จ' }, { status: 502 })
  }
}
