import { Readable } from 'node:stream';
import { Router } from 'express';
import { placeSearchSchema } from '@quitehours/validation';
import {
  fetchGooglePlacePhoto,
  getLivePlaceDetails,
  searchLivePlaces,
} from '../services/placesProvider.js';
import {
  enrichPlacesWithQuietness,
  getPlaceQuietness,
} from '../services/quietnessService.js';

export const placesRouter = Router();

placesRouter.get('/search', async (req, res, next) => {
  try {
    const parsed = placeSearchSchema.parse(req.query);
    const { places, providerStatus } = await searchLivePlaces(parsed);
    let enriched = await enrichPlacesWithQuietness(places);

    if (parsed.quietness) {
      enriched = enriched.filter(
        (p) => p.quietness !== null && p.quietness.level === parsed.quietness
      );
    }

    res.json({
      places: enriched,
      providerStatus,
      appliedFilters: parsed,
      totalCount: enriched.length,
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/nearby', async (req, res, next) => {
  try {
    const parsed = placeSearchSchema.parse(req.query);
    if (parsed.lat === undefined || parsed.lng === undefined) {
      res.status(400).json({
        code: 'LOCATION_REQUIRED',
        message: 'Latitude (lat) and longitude (lng) are required for nearby search.',
      });
      return;
    }

    const { places, providerStatus } = await searchLivePlaces(parsed);
    const enriched = await enrichPlacesWithQuietness(places);

    res.json({
      places: enriched,
      providerStatus,
      appliedFilters: parsed,
      totalCount: enriched.length,
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/photo', async (req, res, next) => {
  try {
    const name = typeof req.query.name === 'string' ? req.query.name : '';
    const maxWidthPx = Number(req.query.maxWidthPx ?? 900);

    if (!name) {
      res.status(400).json({
        code: 'PHOTO_NAME_REQUIRED',
        message: 'Missing photo reference name.',
      });
      return;
    }

    const upstream = await fetchGooglePlacePhoto(name, maxWidthPx);
    if (!upstream || !upstream.ok || !upstream.body) {
      res.status(404).json({
        code: 'PHOTO_UNAVAILABLE',
        message: 'Place photograph is currently unavailable.',
      });
      return;
    }

    const contentType = upstream.headers.get('content-type') ?? 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');

    Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]).pipe(
      res
    );
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/:placeId', async (req, res, next) => {
  try {
    const placeId = req.params.placeId;
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;

    const [{ place, providerStatus }, quietnessData] = await Promise.all([
      getLivePlaceDetails(placeId, lat, lng),
      getPlaceQuietness(placeId),
    ]);

    if (!place) {
      res.json({
        place: null,
        providerStatus,
        quietness: quietnessData,
      });
      return;
    }

    res.json({
      place: {
        ...place,
        quietness: quietnessData.summary,
      },
      providerStatus,
    });
  } catch (err) {
    next(err);
  }
});
