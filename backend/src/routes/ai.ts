import { Router } from 'express';
import {
  aiNaturalSearchSchema,
  aiSummarizeReviewsSchema,
} from '@quitehours/validation';
import {
  parseNaturalLanguageSearch,
  summarizePlaceReviews,
} from '../services/geminiService.js';
import { searchLivePlaces } from '../services/placesProvider.js';
import { enrichPlacesWithQuietness } from '../services/quietnessService.js';

export const aiRouter = Router();

aiRouter.post('/search', async (req, res, next) => {
  try {
    const body = aiNaturalSearchSchema.parse(req.body);
    const { filters, explanation, aiPowered } =
      await parseNaturalLanguageSearch(body.query);

    const searchParams = {
      ...filters,
      lat: body.lat,
      lng: body.lng,
      city: body.city ?? filters.city,
    };

    const { places, providerStatus } = await searchLivePlaces(searchParams);
    let enriched = await enrichPlacesWithQuietness(places);

    if (searchParams.quietness) {
      const quietMatches = enriched.filter(
        (p) => p.quietness !== null && p.quietness.level === searchParams.quietness
      );
      if (quietMatches.length > 0) {
        enriched = quietMatches;
      }
    }

    res.json({
      originalQuery: body.query,
      interpretedFilters: searchParams,
      explanation,
      places: enriched,
      providerStatus,
      aiPowered,
    });
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/summarize-reviews', async (req, res, next) => {
  try {
    const body = aiSummarizeReviewsSchema.parse(req.body);
    const result = await summarizePlaceReviews(body.placeName, body.reviews);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
