import 'server-only'

/**
 * SHA-256 hex digest of a room PIN. This is the DB/Storage lookup key for
 * rooms (see supabase/schema.sql: rooms.pin_hash) — the plaintext PIN is
 * never stored, so a DB or Storage-listing leak doesn't hand out live room
 * codes directly. The PIN is short (6 digits, 10^6 space) so this is
 * defense-in-depth, not a substitute for rate-limiting /verify.
 */
export async function hashPin(pin: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin))
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
}
