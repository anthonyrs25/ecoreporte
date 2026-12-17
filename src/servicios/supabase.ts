import { createClient, SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const clave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let cliente: SupabaseClient | null = null;

// true solo si el .env tiene datos reales
export function supabaseConfigurado(): boolean {
  return Boolean(url && clave && !url.includes('TU-PROYECTO'));
}

export function obtenerSupabase(): SupabaseClient {
  if (!supabaseConfigurado()) {
    throw new Error('Falta configurar Supabase: revisa el archivo .env');
  }
  if (!cliente) {
    // Sin sesión de Supabase: la app usa su propio login local (semana 8)
    cliente = createClient(url!, clave!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return cliente;
}