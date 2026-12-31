import { createQuiteHoursClient } from '@quitehours/api-client';
import { getWebsiteSupabase } from './supabase';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const apiClient = createQuiteHoursClient({
  baseUrl: API_BASE_URL,
  getAccessToken: async () => {
    const supabase = getWebsiteSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  },
});

export function resolveBackendAssetUrl(relativePath: string): string {
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${origin}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`;
}
