export interface Member {
  id: string
  name: string
  isHost: boolean
}

export type FileStorage = 'blob' | 'local'

export interface FileItem {
  id: string
  name: string
  type: string
  size: number
  addedAt: number
  addedBy: string
  /** Where the bytes live: Vercel Blob (cloud) or IndexedDB fallback */
  storage: FileStorage
  /** Public URL when stored on Vercel Blob */
  url?: string
}

export type AuthMethod = 'code6' | 'phrase' | 'password' | 'birthday' | 'color' | 'custom'

export interface RoomAuth {
  method: AuthMethod
  /** Only for method 'custom' — the host's own question */
  question?: string
  answer: string
}

export interface Room {
  pin: string
  createdAt: number
  hostId: string
  members: Member[]
  files: FileItem[]
  /** Room lock configured by the host; absent = open room */
  auth?: RoomAuth
}

export interface CurrentUser {
  id: string
  name: string
}
