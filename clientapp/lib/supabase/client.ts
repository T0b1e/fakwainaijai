import { createClient } from '@supabase/supabase-js'

/**
 * Browser-safe Supabase client. Uses the anon key, which is public by
 * design — real access control happens via RLS policies (server writes
 * use the service-role client in lib/supabase/server.ts instead).
 */
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
)
