import { Router } from 'express';
import {
  updatePreferencesSchema,
  updateProfileSchema,
} from '@quitehours/validation';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createUserSupabaseClient } from '../services/supabase.js';

export const profileRouter = Router();

profileRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const [{ data: profile }, { data: preferences }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', req.user!.id).maybeSingle(),
      supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', req.user!.id)
        .maybeSingle(),
    ]);

    res.json({
      profile: profile
        ? {
            id: profile.id,
            fullName: profile.full_name,
            username: profile.username,
            phoneNumber: profile.phone_number,
            email: profile.email ?? req.user!.email ?? null,
            avatarUrl: profile.avatar_url,
            createdAt: profile.created_at,
            updatedAt: profile.updated_at,
          }
        : null,
      preferences: preferences
        ? {
            userId: preferences.user_id,
            preferredQuietness: preferences.preferred_quietness,
            preferredActivities: preferences.preferred_activities,
            theme: preferences.theme,
            backgroundEffects: preferences.background_effects,
            privacyPublicReports: preferences.privacy_public_reports,
            notificationsEnabled: preferences.notifications_enabled,
            updatedAt: preferences.updated_at,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = updateProfileSchema.parse(req.body);
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const updates: Record<string, unknown> = { id: req.user!.id };
    if (body.fullName !== undefined) updates.full_name = body.fullName;
    if (body.username !== undefined) updates.username = body.username;
    if (body.phoneNumber !== undefined) updates.phone_number = body.phoneNumber;
    if (body.avatarUrl !== undefined) updates.avatar_url = body.avatarUrl;

    const { data, error } = await supabase
      .from('profiles')
      .upsert(updates, { onConflict: 'id' })
      .select()
      .single();

    if (error || !data) {
      res.status(400).json({
        code: 'PROFILE_UPDATE_FAILED',
        message: error?.message ?? 'Could not update profile.',
      });
      return;
    }

    res.json({
      profile: {
        id: data.id,
        fullName: data.full_name,
        username: data.username,
        phoneNumber: data.phone_number,
        email: data.email,
        avatarUrl: data.avatar_url,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch('/preferences', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = updatePreferencesSchema.parse(req.body);
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const updates: Record<string, unknown> = { user_id: req.user!.id };
    if (body.preferredQuietness !== undefined) {
      updates.preferred_quietness = body.preferredQuietness;
    }
    if (body.preferredActivities !== undefined) {
      updates.preferred_activities = body.preferredActivities;
    }
    if (body.theme !== undefined) updates.theme = body.theme;
    if (body.backgroundEffects !== undefined) {
      updates.background_effects = body.backgroundEffects;
    }
    if (body.privacyPublicReports !== undefined) {
      updates.privacy_public_reports = body.privacyPublicReports;
    }
    if (body.notificationsEnabled !== undefined) {
      updates.notifications_enabled = body.notificationsEnabled;
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(updates, { onConflict: 'user_id' })
      .select()
      .single();

    if (error || !data) {
      res.status(400).json({
        code: 'PREFERENCES_UPDATE_FAILED',
        message: error?.message ?? 'Could not update preferences.',
      });
      return;
    }

    res.json({
      preferences: {
        userId: data.user_id,
        preferredQuietness: data.preferred_quietness,
        preferredActivities: data.preferred_activities,
        theme: data.theme,
        backgroundEffects: data.background_effects,
        privacyPublicReports: data.privacy_public_reports,
        notificationsEnabled: data.notifications_enabled,
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
});
