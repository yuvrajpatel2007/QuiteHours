import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createUserSupabaseClient } from '../services/supabase.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      res.status(400).json({ code: 'DB_ERROR', message: error.message });
      return;
    }

    const notifications = (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      body: row.body,
      isRead: row.is_read,
      createdAt: row.created_at,
    }));

    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch('/:id/read', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id);

    if (error) {
      res.status(400).json({ code: 'UPDATE_FAILED', message: error.message });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
