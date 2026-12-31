import { Router } from 'express';
import type { ProviderStatus } from '@quitehours/shared';
import { getPlacesProviderStatus } from '../services/placesProvider.js';
import { isGeminiConfigured } from '../services/geminiService.js';
import { isSupabaseConfigured } from '../services/supabase.js';

export const statusRouter = Router();

statusRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'quitehours-backend',
    timestamp: new Date().toISOString(),
  });
});

statusRouter.get('/status', (_req, res) => {
  const status: ProviderStatus = {
    places: getPlacesProviderStatus(),
    gemini: {
      available: isGeminiConfigured(),
      message: isGeminiConfigured()
        ? 'Gemini AI is configured on the backend.'
        : 'GEMINI_API_KEY is not set. Natural language search uses keyword fallback.',
    },
    supabase: {
      available: isSupabaseConfigured(),
      message: isSupabaseConfigured()
        ? 'Supabase database and authentication are configured.'
        : 'Supabase environment variables are not configured yet.',
    },
  };

  res.json(status);
});
