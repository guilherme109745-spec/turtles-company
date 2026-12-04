import { createClient } from '@supabase/supabase-js'
import { configured } from './utils'

const url = import.meta.env.VITE_SUPABASE_URL || 'https://project-not-configured.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'not-configured'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
export { configured }
