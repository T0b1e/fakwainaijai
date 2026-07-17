import 'server-only'
import { createClient } from '@supabase/supabase-js'

/**
 * Service-role Supabase client — full DB/Storage access, bypasses RLS.
 * Import only from app/api route handlers, never from client components
 * ('server-only' throws a build error if that happens).
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)
