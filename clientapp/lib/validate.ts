/**
 * Input allowlists for values that flow from the URL/body straight into a
 * Supabase query filter. supabase-js parameterizes every `.eq()`/`.insert()`
 * call via PostgREST, so none of this is exploitable today — but validating
 * shape at the boundary is cheap and stops a future raw `.rpc()`/`.or()`
 * call (or a copy-pasted route) from turning into an injection point.
 */

const PIN_RE = /^\d{6}$/
/** Client-generated ids (member/file ids) — see lib/room.ts generateId */
const ID_RE = /^[a-z0-9]{1,64}$/i
const TOKEN_RE = /^[a-f0-9]{32}$/

export function isValidPin(pin: string): boolean {
  return PIN_RE.test(pin)
}

export function isValidId(id: string): boolean {
  return ID_RE.test(id)
}

export function isValidInviteToken(token: string): boolean {
  return TOKEN_RE.test(token)
}
