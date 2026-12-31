import type { NextFunction, Request, Response } from 'express';
import type { User } from '@supabase/supabase-js';
import { getSupabasePublic, isSupabaseConfigured } from '../services/supabase.js';

export interface AuthenticatedRequest extends Request {
  user?: User;
  accessToken?: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      message:
        'Authentication is unavailable until Supabase environment variables are configured.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Please sign in to perform this action.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const supabase = getSupabasePublic();
  if (!supabase) {
    res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase client could not be initialized.',
    });
    return;
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({
      code: 'INVALID_TOKEN',
      message: 'Your session has expired or is invalid. Please sign in again.',
    });
    return;
  }

  req.user = data.user;
  req.accessToken = token;
  next();
}
