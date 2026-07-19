import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { hashIp } from '@/lib/log'

/**
 * Thin wrapper over Cloudflare's native Rate Limiting bindings
 * (docs/SECURITY-VAPT.md 2.1/2.2/4.2/6.1). Keys are the same hashed-IP
 * fingerprint used in security logs, never the raw address.
 *
 * Fails open (returns true) if the binding isn't available — local `next
 * dev` without wrangler bindings wired, or a future non-Cloudflare deploy
 * target — so rate limiting is defense-in-depth, not a hard dependency for
 * the app to function.
 */
export async function checkRateLimit(
  binding: 'VERIFY_LIMITER' | 'VERIFY_COOLDOWN_LIMITER' | 'ROOM_CREATE_LIMITER' | 'CONTACT_LIMITER',
  request: Request,
  extraKey?: string
): Promise<boolean> {
  try {
    const { env } = getCloudflareContext()
    const limiter = env[binding]
    if (!limiter) return true

    const ip = await hashIp(request)
    const key = extraKey ? `${ip}:${extraKey}` : ip
    const { success } = await limiter.limit({ key })
    return success
  } catch {
    return true
  }
}
