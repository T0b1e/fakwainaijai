export interface Member {
  id: string
  name: string
  isHost: boolean
}

export interface FileItem {
  id: string
  name: string
  type: string
  size: number
  addedAt: number
  addedBy: string
}

export interface Room {
  pin: string
  createdAt: number
  hostId: string
  members: Member[]
  files: FileItem[]
}

export interface CurrentUser {
  id: string
  name: string
}
