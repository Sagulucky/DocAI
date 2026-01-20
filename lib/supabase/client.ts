import { createBrowserClient } from '@supabase/ssr'

let client: ReturnType<typeof createBrowserClient> | null = null

export function getSupabaseClient() {
  if (client) {
    return client
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    // Throw a descriptive error so the UI can show something better than "Failed to fetch".
    throw new Error(
      'Supabase is not configured. Please create a `.env.local` file with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see `env.example`).'
    )
  }

  client = createBrowserClient(
    url,
    anonKey
  )

  return client
}
