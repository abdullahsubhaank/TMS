import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null

export const isSupabaseConfigured = Boolean(supabase)
// Demo access is opt-in and development-only. It can never be enabled by a Vercel build.
export const isDemoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true'
