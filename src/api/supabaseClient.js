import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
	// Provide a clear runtime error to help developers configure env vars
	// We don't throw immediately to avoid breaking some tooling, but log prominently.
	// When running the app, missing these will cause runtime failures; this message helps debug.
	// eslint-disable-next-line no-console
	console.warn('[supabaseClient] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment.\n' +
		'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local or your host environment.');
}

/** @type {import('@supabase/supabase-js').SupabaseClient} */
export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

export function ensureSupabaseConfig() {
	if (!supabaseUrl || !supabaseAnonKey) {
		throw new Error('Supabase config missing: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required');
	}
	return true;
}