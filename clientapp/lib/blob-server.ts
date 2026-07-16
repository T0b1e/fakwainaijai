import { list } from '@vercel/blob'
import { getCloudflareContext } from '@opennextjs/cloudflare'

/**
 * Server-side Vercel Blob config + usage.
 * Token comes from the Cloudflare env (production) or process.env (next dev).
 * Quota is a demo guardrail (BLOB_QUOTA_GB, default 25 GB) — Vercel bills by
 * usage, so this cap is what keeps the demo from spending money.
 */

type BlobEnv = {
  BLOB_READ_WRITE_TOKEN?: string
  BLOB_QUOTA_GB?: string
}

export function getBlobConfig(): { token?: string; quotaBytes: number } {
  let token: string | undefined
  let quotaGb: string | undefined
  try {
    const { env } = getCloudflareContext()
    const blobEnv = env as BlobEnv
    token = blobEnv.BLOB_READ_WRITE_TOKEN
    quotaGb = blobEnv.BLOB_QUOTA_GB
  } catch {
    // not in a Cloudflare context (e.g. plain next dev)
  }
  token = token ?? process.env.BLOB_READ_WRITE_TOKEN
  quotaGb = quotaGb ?? process.env.BLOB_QUOTA_GB

  const gb = Number(quotaGb)
  const quotaBytes = (Number.isFinite(gb) && gb > 0 ? gb : 25) * 1024 ** 3
  return { token, quotaBytes }
}

/** Sum the size of every blob in the store (paginated). */
export async function getUsedBytes(token: string): Promise<number> {
  let used = 0
  let cursor: string | undefined
  do {
    const res = await list({ token, cursor, limit: 1000 })
    used += res.blobs.reduce((sum, b) => sum + b.size, 0)
    cursor = res.hasMore ? res.cursor : undefined
  } while (cursor)
  return used
}
