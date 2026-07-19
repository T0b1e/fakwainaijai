import 'server-only'

/**
 * Security/audit logging — see docs/SECURITY-VAPT.md §7.3.
 *
 * Two rules, one legal and one practical:
 *  - Signed URLs, lock answers, and PINs never reach the log line raw. A PIN
 *    is this app's only credential (see the threat model: knowing the PIN
 *    *is* access), so it's treated like a password, not an identifier —
 *    hashed the same way IPs are.
 *  - IP addresses are personal data under PDPA/GDPR, so we log only a salted
 *    hash: enough to correlate repeat attempts from the same address (brute
 *    force detection, abuse blocking) without persisting the raw address
 *    anywhere logs might outlive their purpose. Set a retention limit
 *    (30 days is a reasonable default) at the log sink — Cloudflare
 *    Logpush / Vercel log drains — not in application code.
 */

const SENSITIVE_KEYS = new Set([
  'answer', 'authanswer', 'auth_answer', 'password', 'pin_hash', 'pinhash', 'pin',
  'token', 'cookie', 'set-cookie', 'authorization', 'signedurl', 'signed_url', 'url',
  'secret', 'sessiontoken', 'session_token', 'authquestion', 'auth_question',
])

let cachedPepperKey: Promise<CryptoKey> | null = null

function pepperKey(): Promise<CryptoKey> {
  if (!cachedPepperKey) {
    // Deliberately separate from ROOM_SESSION_SECRET: a log pepper only
    // needs to be stable, not kept as tightly guarded as the session-signing
    // key, and rotating one shouldn't force rotating the other.
    const secret = process.env.LOG_HASH_SALT
    if (!secret) throw new Error('LOG_HASH_SALT is not set')
    cachedPepperKey = crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
  }
  return cachedPepperKey
}

async function hmacHex(value: string): Promise<string> {
  const key = await pepperKey()
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  // Truncated to 16 hex chars (64 bits) — plenty to correlate repeat
  // offenders, short enough to make clear it's a fingerprint, not the
  // full hash a "just reverse it" attacker would want anyway (it's HMAC'd).
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16)
}

/** Best-effort client IP behind Cloudflare/Vercel. Never log the return value raw — pass it through hashIp(). */
export function getClientIp(request: Request): string | null {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    null
  )
}

/** One-way, salted, deterministic: the same IP always hashes the same (so abuse from one source correlates across requests) but the raw address is never persisted. */
export async function hashIp(request: Request): Promise<string> {
  const ip = getClientIp(request)
  return ip ? `ip_${await hmacHex(ip)}` : 'ip_unknown'
}

/** Same treatment for PINs — the PIN is a credential here, not an id (see module docblock), so it's hashed before it can reach a log line. */
export async function hashPin(pin: string): Promise<string> {
  return `pin_${await hmacHex(pin)}`
}

/**
 * Defense-in-depth for the `details` bag on logSecurityEvent: strips known
 * sensitive keys and anything URL-shaped (catches signed URLs, which carry
 * their auth token in the query string) before an object is serialized.
 * This is a backstop, not the primary control — don't rely on it instead of
 * simply not passing secrets into `details`.
 */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]'
      } else if (typeof v === 'string' && /^https?:\/\//i.test(v)) {
        out[k] = '[REDACTED_URL]'
      } else {
        out[k] = redact(v)
      }
    }
    return out
  }
  return value
}

interface SecurityLogFields {
  /** Dot-namespaced event name, e.g. "verify.attempt", "room.delete", "member.kick". */
  event: string
  outcome: 'ok' | 'denied' | 'error'
  request: Request
  /** Raw PIN — hashed before logging, never written as-is. */
  pin?: string
  /** Extra non-secret context (e.g. memberId). Passed through redact() as a backstop. */
  details?: Record<string, unknown>
}

/**
 * Structured audit line for security-relevant actions: lock verification
 * attempts, host actions (room delete, member kick), rate-limit hits.
 * Emits one JSON object per line so it stays greppable/parseable in
 * Cloudflare/Vercel log tooling without a logging service dependency.
 *
 * What it captures and why (this is the "good log" shape for this app):
 *  - ts, event, outcome — what happened and when.
 *  - ip — hashed (see hashIp) so abuse can be correlated without storing PII.
 *  - pin — hashed (see hashPin) so the credential itself never lands in logs.
 *  - path, method — request routing info, never the query string (signed
 *    URLs and the `?uid=` host-assertion live there).
 * What it deliberately never captures: request/response bodies, cookies,
 * Authorization headers, signed URLs, lock answers, or raw PINs.
 */
export async function logSecurityEvent({ event, outcome, request, pin, details }: SecurityLogFields): Promise<void> {
  const entry = {
    ts: new Date().toISOString(),
    event,
    outcome,
    ip: await hashIp(request),
    ...(pin ? { pin: await hashPin(pin) } : {}),
    path: new URL(request.url).pathname,
    method: request.method,
    ...(details && Object.keys(details).length ? { details: redact(details) } : {}),
  }
  console.log(JSON.stringify(entry))
}
