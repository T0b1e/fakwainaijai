import type { Room, CurrentUser } from './types'

const ROOMS_KEY = 'fwj_rooms'
const USER_KEY = 'fwj_user'

export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

function getRooms(): Record<string, Room> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem(ROOMS_KEY) || '{}')
  } catch {
    return {}
  }
}

export function getRoom(pin: string): Room | null {
  return getRooms()[pin] ?? null
}

export function saveRoom(room: Room): void {
  if (typeof window === 'undefined') return
  const rooms = getRooms()
  rooms[room.pin] = room
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms))
}

export function deleteRoom(pin: string): void {
  if (typeof window === 'undefined') return
  const rooms = getRooms()
  delete rooms[pin]
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms))
}

export function getCurrentUser(): CurrentUser | null {
  if (typeof window === 'undefined') return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function saveCurrentUser(user: CurrentUser): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}
