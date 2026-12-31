import { Router } from 'express';
import { createQuietnessReportSchema } from '@quitehours/validation';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getPlaceQuietness } from '../services/quietnessService.js';
import { createUserSupabaseClient } from '../services/supabase.js';

export const quietnessRouter = Router();

quietnessRouter.get('/me/all', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { data, error } = await supabase
      .from('quietness_reports')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('reported_at', { ascending: false });

    if (error) {
      res.status(400).json({ code: 'DB_ERROR', message: error.message });
      return;
    }

    const reports = (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      googlePlaceId: row.google_place_id,
      placeName: row.place_name ?? undefined,
      quietnessLevel: row.quietness_level,
      activityType: row.activity_type,
      timePeriod: row.time_period,
      reportText: row.report_text,
      reportedAt: row.reported_at,
    }));

    res.json({ reports });
  } catch (err) {
    next(err);
  }
});

quietnessRouter.get('/:placeId', async (req, res, next) => {
  try {
    const result = await getPlaceQuietness(req.params.placeId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

quietnessRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = createQuietnessReportSchema.parse(req.body);
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    if (body.placeName) {
      await supabase.from('place_references').upsert(
        {
          google_place_id: body.googlePlaceId,
          name: body.placeName,
          formatted_address: body.placeAddress ?? '',
          last_synced_at: new Date().toISOString(),
        },
        { onConflict: 'google_place_id' }
      );
    }

    const { data, error } = await supabase
      .from('quietness_reports')
      .insert({
        user_id: req.user!.id,
        google_place_id: body.googlePlaceId,
        place_name: body.placeName ?? null,
        quietness_level: body.quietnessLevel,
        activity_type: body.activityType,
        time_period: body.timePeriod,
        report_text: body.reportText,
      })
      .select()
      .single();

    if (error || !data) {
      res.status(400).json({
        code: 'REPORT_CREATE_FAILED',
        message: error?.message ?? 'Could not save quietness report.',
      });
      return;
    }

    const { summary } = await getPlaceQuietness(body.googlePlaceId);

    res.status(201).json({
      report: {
        id: data.id,
        userId: data.user_id,
        googlePlaceId: data.google_place_id,
        placeName: data.place_name ?? undefined,
        quietnessLevel: data.quietness_level,
        activityType: data.activity_type,
        timePeriod: data.time_period,
        reportText: data.report_text,
        reportedAt: data.reported_at,
      },
      summary,
    });
  } catch (err) {
    next(err);
  }
});

quietnessRouter.delete('/:reportId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { error } = await supabase
      .from('quietness_reports')
      .delete()
      .eq('id', req.params.reportId)
      .eq('user_id', req.user!.id);

    if (error) {
      res.status(400).json({ code: 'DELETE_FAILED', message: error.message });
      return;
    }

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
