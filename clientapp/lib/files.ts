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

export async function uploadRoomFile(
  pin: string,
  id: string,
  file: File,
  addedBy: string,
  uid: string,
  onProgress?: (fraction: number) => void,
): Promise<UploadedFile> {
  const form = new FormData()
  form.set('file', file)
  form.set('id', id)
  form.set('addedBy', addedBy)
  form.set('uid', uid)

  // XHR (not fetch) so we can report real upload progress for the loading bar.
  return new Promise<UploadedFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/rooms/${pin}/files`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total)
    }
    xhr.onload = () => {
      let body: unknown = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        // non-JSON response, handled by the status check below
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as UploadedFile)
      } else {
        const message = (body as { error?: string } | null)?.error ?? 'upload failed'
        reject(new Error(message))
      }
    }
    xhr.onerror = () => reject(new Error('upload failed'))
    xhr.send(form)
  })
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

// Executable/script/macro extensions we warn about before upload. Not a
// security boundary (renaming defeats it) — just a heads-up for users who
// might not expect to receive/share a runnable file on a public machine.
const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'msi', 'msp', 'msc', 'bat', 'cmd', 'com', 'scr', 'pif', 'gadget',
  'application', 'hta', 'cpl', 'reg', 'lnk', 'inf', 'scf', 'vb', 'vbs', 'vbe',
  'js', 'jse', 'ws', 'wsf', 'wsh', 'ps1', 'ps1xml', 'psc1', 'psd1', 'psm1',
  'jar', 'apk', 'ipa', 'appx', 'appxbundle', 'dmg', 'pkg', 'run', 'sh', 'bin',
  'deb', 'rpm', 'iso', 'docm', 'xlsm', 'pptm', 'dotm', 'xltm', 'potm',
])

export function isDangerousFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase()
  return !!ext && ext !== name.toLowerCase() && DANGEROUS_EXTENSIONS.has(ext)
}

export { FILE_SIZE_LIMIT_BYTES, FREE_ROOM_QUOTA_BYTES }

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}
