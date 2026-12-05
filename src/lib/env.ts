export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  mapsKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined,
}
export const backendConfigured = Boolean(env.supabaseUrl && env.supabaseKey)
export const mapsConfigured = Boolean(env.mapsKey)
