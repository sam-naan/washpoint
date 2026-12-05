import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

// Placeholder values keep the app bootable (showing a setup notice) when env vars are missing.
export const supabase = createClient(env.supabaseUrl ?? 'http://localhost:54321', env.supabaseKey ?? 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
})
