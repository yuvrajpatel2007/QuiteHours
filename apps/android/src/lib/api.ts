import { createQuiteHoursClient } from '@quitehours/api-client';
import { getMobileSupabase } from './supabase';

// On Android Emulator, 10.0.2.2 maps to host localhost:4000
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000/api';

export const mobileApiClient = createQuiteHoursClient({
  baseUrl: API_BASE_URL,
  getAccessToken: async () => {
    const supabase = getMobileSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  },
});

export function resolveMobileAssetUrl(relativePath: string): string {
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${origin}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`;
}
