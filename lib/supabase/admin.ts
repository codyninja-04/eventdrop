import { createClient } from '@supabase/supabase-js'

// Service-role client. Server-only — never import this from a client component.
// Bypasses RLS, so use it deliberately (cron jobs, admin reads of auth users).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
    }
  )
}
