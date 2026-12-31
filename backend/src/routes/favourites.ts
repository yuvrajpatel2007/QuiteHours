import { Router } from 'express';
import { addFavouriteSchema } from '@quitehours/validation';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createUserSupabaseClient } from '../services/supabase.js';

export const favouritesRouter = Router();

favouritesRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { data, error } = await supabase
      .from('favourites')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ code: 'DB_ERROR', message: error.message });
      return;
    }

    const favourites = (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      googlePlaceId: row.google_place_id,
      placeName: row.place_name,
      placeAddress: row.place_address,
      category: row.category,
      photoUrl: row.photo_url,
      googleMapsUri: row.google_maps_uri,
      createdAt: row.created_at,
    }));

    res.json({ favourites });
  } catch (err) {
    next(err);
  }
});

favouritesRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = addFavouriteSchema.parse(req.body);
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { data, error } = await supabase
      .from('favourites')
      .upsert(
        {
          user_id: req.user!.id,
          google_place_id: body.googlePlaceId,
          place_name: body.placeName,
          place_address: body.placeAddress,
          category: body.category,
          photo_url: body.photoUrl ?? null,
          google_maps_uri:
            body.googleMapsUri ??
            `https://www.google.com/maps/place/?q=place_id:${body.googlePlaceId}`,
        },
        { onConflict: 'user_id,google_place_id' }
      )
      .select()
      .single();

    if (error || !data) {
      res.status(400).json({
        code: 'FAVOURITE_SAVE_FAILED',
        message: error?.message ?? 'Could not save favourite.',
      });
      return;
    }

    res.status(201).json({
      favourite: {
        id: data.id,
        userId: data.user_id,
        googlePlaceId: data.google_place_id,
        placeName: data.place_name,
        placeAddress: data.place_address,
        category: data.category,
        photoUrl: data.photo_url,
        googleMapsUri: data.google_maps_uri,
        createdAt: data.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

favouritesRouter.delete('/:googlePlaceId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken!);
    if (!supabase) {
      res.status(503).json({ code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase unavailable.' });
      return;
    }

    const { error } = await supabase
      .from('favourites')
      .delete()
      .eq('user_id', req.user!.id)
      .eq('google_place_id', req.params.googlePlaceId);

    if (error) {
      res.status(400).json({ code: 'DELETE_FAILED', message: error.message });
      return;
    }

    res.json({ removed: true });
  } catch (err) {
    next(err);
  }
});
