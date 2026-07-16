import { upload } from '@vercel/blob/client'

/**
 * Client-side Vercel Blob helpers.
 * Every function degrades gracefully: if the cloud store is unconfigured,
 * full, or unreachable, callers fall back to local IndexedDB storage.
 */

export interface BlobUsage {
  enabled: boolean
  used: number
  limit: number
  available: number
}

/** null = usage unknown (API unreachable) → treat cloud as unavailable */
export async function getBlobUsage(): Promise<BlobUsage | null> {
  try {
    const res = await fetch('/api/blob/usage')
    if (!res.ok) return null
    const data = (await res.json()) as Partial<BlobUsage>
    return typeof data.used === 'number' ? (data as BlobUsage) : null
  } catch {
    return null
  }
}

/** Uploads straight from the browser to Vercel Blob (quota re-checked server-side) */
export async function uploadToBlob(file: File): Promise<{ url: string }> {
  const blob = await upload(file.name, file, {
    access: 'public',
    handleUploadUrl: '/api/blob/upload',
    clientPayload: JSON.stringify({ size: file.size }),
  })
  return { url: blob.url }
}

/** Fire-and-forget cleanup — a failed delete only leaves an orphan blob */
export async function deleteBlobUrls(urls: string[]): Promise<void> {
  if (!urls.length) return
  try {
    await fetch('/api/blob/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls }),
    })
  } catch {
    // ignore — expiry/close cleanup should never block the user
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}
