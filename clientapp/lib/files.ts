import { FILE_SIZE_LIMIT_BYTES, FREE_ROOM_QUOTA_BYTES } from './quota'

/**
 * Client-side helpers for room files stored in Supabase Storage via
 * /api/rooms/:pin/files. Every function degrades gracefully: if the
 * upload fails (quota, network, size), callers fall back to local
 * IndexedDB storage (lib/storage.ts) so the user never loses the file.
 */

export interface UploadedFile {
  id: string
  name: string
  type: string
  size: number
  url: string
}

export async function uploadRoomFile(pin: string, id: string, file: File, addedBy: string, uid: string): Promise<UploadedFile> {
  const form = new FormData()
  form.set('file', file)
  form.set('id', id)
  form.set('addedBy', addedBy)
  form.set('uid', uid)

  const res = await fetch(`/api/rooms/${pin}/files`, { method: 'POST', body: form })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? 'upload failed')
  }
  return res.json()
}

export async function deleteRoomFile(pin: string, fileId: string, uid: string): Promise<void> {
  try {
    await fetch(`/api/rooms/${pin}/files/${fileId}?uid=${encodeURIComponent(uid)}`, { method: 'DELETE' })
  } catch {
    // ignore — expiry/close cleanup should never block the user
  }
}

export function fitsSizeLimit(size: number): boolean {
  return size <= FILE_SIZE_LIMIT_BYTES
}

export { FILE_SIZE_LIMIT_BYTES, FREE_ROOM_QUOTA_BYTES }

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}
