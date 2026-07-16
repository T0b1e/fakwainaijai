import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { getBlobConfig, getUsedBytes } from '@/lib/blob-server'

/**
 * Token exchange for client-side uploads to Vercel Blob.
 * The quota is re-checked here on every upload so the client-side
 * pre-check can't be bypassed and the store never exceeds the cap.
 */
export async function POST(request: Request) {
  const { token, quotaBytes } = getBlobConfig()
  if (!token) {
    return Response.json({ error: 'พื้นที่คลาวด์ยังไม่ถูกตั้งค่า' }, { status: 503 })
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null
  if (!body) {
    return Response.json({ error: 'คำขอไม่ถูกต้อง' }, { status: 400 })
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const declaredSize = Number(
          clientPayload ? (JSON.parse(clientPayload) as { size?: number }).size : NaN
        )

        const used = await getUsedBytes(token)
        const available = quotaBytes - used
        if (available <= 0 || (Number.isFinite(declaredSize) && declaredSize > available)) {
          throw new Error('QUOTA_EXCEEDED')
        }

        return {
          addRandomSuffix: true,
          // hard cap: even a lying client can't push the store past the quota
          maximumSizeInBytes: Math.max(1, available),
          tokenPayload: JSON.stringify({ uploadedAt: Date.now() }),
        }
      },
      onUploadCompleted: async () => {
        // nothing to persist server-side — room metadata lives on the client
      },
    })

    return Response.json(jsonResponse)
  } catch (err) {
    const message = err instanceof Error && err.message.includes('QUOTA_EXCEEDED')
      ? 'พื้นที่คลาวด์เต็มแล้ว'
      : 'อัปโหลดไม่สำเร็จ'
    return Response.json({ error: message }, { status: 400 })
  }
}
