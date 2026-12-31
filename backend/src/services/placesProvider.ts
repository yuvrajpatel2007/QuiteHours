import {
  buildGoogleMapsDirectionsUrl,
  calculateDistanceKm,
  PLACE_CATEGORIES,
  type Place,
  type PlaceCategory,
  type PlaceSearchParams,
  type ProviderStatus,
} from '@quitehours/shared';
import { env } from '../config/env.js';

const PLACES_API_BASE = 'https://places.googleapis.com/v1';

const SEARCH_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.types',
  'places.primaryType',
  'places.rating',
  'places.userRatingCount',
  'places.regularOpeningHours',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.googleMapsUri',
  'places.photos',
  'places.goodForChildren',
  'places.outdoorSeating',
  'places.restroom',
  'places.allowsDogs',
].join(',');

const DETAILS_FIELD_MASK = [
  ...SEARCH_FIELD_MASK.split(',').map((f) => f.replace(/^places\./, '')),
  'reviews',
].join(',');

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const BILLING_BACKOFF_MS = 5 * 60 * 1000;

const searchCache = new Map<string, CacheEntry<Place[]>>();
const detailsCache = new Map<string, CacheEntry<Place | null>>();
let billingBlockedUntil = 0;

function mapGoogleTypesToCategory(types: string[] = []): PlaceCategory {
  if (types.includes('cafe') || types.includes('coffee_shop')) return 'cafe';
  if (types.includes('restaurant')) return 'restaurant';
  if (types.includes('library')) return 'library';
  if (types.includes('university')) return 'study_space';
  if (types.includes('park') || types.includes('botanical_garden')) return 'park';
  if (types.includes('shopping_mall') || types.includes('book_store')) {
    return 'shopping';
  }
  if (types.includes('plaza') || types.includes('community_center')) {
    return 'public_space';
  }
  return 'other';
}

function extractFacilities(raw: Record<string, unknown>): string[] {
  const facilities: string[] = [];
  if (raw.outdoorSeating === true) facilities.push('Outdoor seating');
  if (raw.restroom === true) facilities.push('Restroom available');
  if (raw.goodForChildren === true) facilities.push('Family friendly');
  if (raw.allowsDogs === true) facilities.push('Pet friendly');
  return facilities;
}

function mapRawGooglePlace(
  raw: Record<string, unknown>,
  userLat?: number,
  userLng?: number
): Place {
  const id = String(raw.id ?? '');
  const displayName = raw.displayName as { text?: string } | undefined;
  const loc = raw.location as { latitude?: number; longitude?: number } | undefined;
  const lat = loc?.latitude ?? 0;
  const lng = loc?.longitude ?? 0;
  const types = Array.isArray(raw.types) ? (raw.types as string[]) : [];

  const rawPhotos = Array.isArray(raw.photos)
    ? (raw.photos as Array<{
        name: string;
        widthPx?: number;
        heightPx?: number;
        authorAttributions?: Array<{
          displayName?: string;
          uri?: string;
          photoUri?: string;
        }>;
      }>)
    : [];

  const photos = rawPhotos.slice(0, 6).map((p) => ({
    name: p.name,
    url: `/api/places/photo?name=${encodeURIComponent(p.name)}&maxWidthPx=900`,
    widthPx: p.widthPx,
    heightPx: p.heightPx,
    authorAttributions: (p.authorAttributions ?? []).map((a) => ({
      displayName: a.displayName ?? 'Google Maps Contributor',
      uri: a.uri,
      photoUri: a.photoUri,
    })),
  }));

  const opening = raw.regularOpeningHours as
    | { openNow?: boolean; weekdayDescriptions?: string[] }
    | undefined;

  const rawReviews = Array.isArray(raw.reviews)
    ? (raw.reviews as Array<{
        authorAttribution?: { displayName?: string };
        rating?: number;
        text?: { text?: string };
        relativePublishTimeDescription?: string;
        publishTime?: string;
      }>)
    : undefined;

  const distanceKm =
    userLat !== undefined && userLng !== undefined && lat && lng
      ? calculateDistanceKm(userLat, userLng, lat, lng)
      : undefined;

  return {
    googlePlaceId: id,
    name: displayName?.text ?? 'Unnamed Place',
    formattedAddress: String(raw.formattedAddress ?? ''),
    category: mapGoogleTypesToCategory(types),
    types,
    location: { lat, lng },
    rating: typeof raw.rating === 'number' ? raw.rating : undefined,
    userRatingCount:
      typeof raw.userRatingCount === 'number' ? raw.userRatingCount : undefined,
    openingHours: opening
      ? {
          openNow: opening.openNow,
          weekdayDescriptions: opening.weekdayDescriptions,
        }
      : undefined,
    nationalPhoneNumber:
      typeof raw.nationalPhoneNumber === 'string'
        ? raw.nationalPhoneNumber
        : undefined,
    internationalPhoneNumber:
      typeof raw.internationalPhoneNumber === 'string'
        ? raw.internationalPhoneNumber
        : undefined,
    websiteUri:
      typeof raw.websiteUri === 'string' ? raw.websiteUri : undefined,
    googleMapsUri:
      typeof raw.googleMapsUri === 'string'
        ? raw.googleMapsUri
        : buildGoogleMapsDirectionsUrl(lat, lng, id),
    directionsUrl: buildGoogleMapsDirectionsUrl(lat, lng, id),
    photos,
    facilities: extractFacilities(raw),
    distanceKm,
    quietness: null,
    reviews: rawReviews?.map((r) => ({
      authorName: r.authorAttribution?.displayName ?? 'Google User',
      rating: r.rating ?? 0,
      text: r.text?.text ?? '',
      relativePublishTimeDescription: r.relativePublishTimeDescription,
      publishTime: r.publishTime,
    })),
  };
}

export function getPlacesProviderStatus(): ProviderStatus['places'] {
  if (env.placesProviderMode === 'setup_required') {
    return {
      available: false,
      status: 'billing_required',
      message:
        'Live Google Places discovery is in setup mode. Enable Google Maps Platform billing and set GOOGLE_PLACES_API_KEY to activate live place search.',
    };
  }

  if (!env.googlePlacesApiKey) {
    return {
      available: false,
      status: 'api_key_missing',
      message:
        'GOOGLE_PLACES_API_KEY is not configured. Add a valid key with Google Maps Platform billing enabled to discover live places.',
    };
  }

  if (Date.now() < billingBlockedUntil) {
    return {
      available: false,
      status: 'billing_required',
      message:
        'Google Places API returned a billing or permission error. Live search is paused to avoid repeated failed requests until billing is enabled.',
    };
  }

  return {
    available: true,
    status: 'ready',
    message: 'Google Places API (New) is configured and ready.',
  };
}

function handleGoogleErrorResponse(
  status: number,
  bodyText: string
): ProviderStatus['places'] {
  const lower = bodyText.toLowerCase();
  if (
    status === 403 ||
    lower.includes('billing') ||
    lower.includes('permission_denied')
  ) {
    billingBlockedUntil = Date.now() + BILLING_BACKOFF_MS;
    return {
      available: false,
      status: 'billing_required',
      message:
        'Google Places API requires an active Google Cloud billing account. Enable billing on your project to load live places.',
    };
  }

  return {
    available: false,
    status: 'provider_error',
    message: `Google Places provider returned HTTP ${status}.`,
  };
}

export async function searchLivePlaces(
  params: PlaceSearchParams
): Promise<{
  places: Place[];
  providerStatus: ProviderStatus['places'];
}> {
  const status = getPlacesProviderStatus();
  if (!status.available) {
    return { places: [], providerStatus: status };
  }

  const cacheKey = JSON.stringify(params);
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { places: cached.value, providerStatus: status };
  }

  const categoryMeta = params.category
    ? PLACE_CATEGORIES.find((c) => c.id === params.category)
    : undefined;

  const hasCoords = params.lat !== undefined && params.lng !== undefined;
  const textParts = [params.query, categoryMeta?.label, params.city]
    .filter(Boolean)
    .join(' ')
    .trim();

  try {
    let response: Response;

    if (textParts.length > 0) {
      const body: Record<string, unknown> = {
        textQuery: textParts,
        maxResultCount: 15,
      };
      if (params.openNow !== undefined) {
        body.openNow = params.openNow;
      }
      if (hasCoords) {
        body.locationBias = {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: params.radiusMeters ?? 5000,
          },
        };
      }

      response = await fetch(`${PLACES_API_BASE}/places:searchText`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googlePlacesApiKey,
          'X-Goog-FieldMask': SEARCH_FIELD_MASK,
        },
        body: JSON.stringify(body),
      });
    } else if (hasCoords) {
      const body: Record<string, unknown> = {
        includedTypes: categoryMeta?.googleIncludedTypes ?? [
          'cafe',
          'park',
          'library',
          'restaurant',
        ],
        maxResultCount: 15,
        locationRestriction: {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: params.radiusMeters ?? 5000,
          },
        },
      };

      response = await fetch(`${PLACES_API_BASE}/places:searchNearby`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googlePlacesApiKey,
          'X-Goog-FieldMask': SEARCH_FIELD_MASK,
        },
        body: JSON.stringify(body),
      });
    } else {
      return {
        places: [],
        providerStatus: status,
      };
    }

    if (!response.ok) {
      const text = await response.text();
      return {
        places: [],
        providerStatus: handleGoogleErrorResponse(response.status, text),
      };
    }

    const data = (await response.json()) as {
      places?: Array<Record<string, unknown>>;
    };
    const places = (data.places ?? []).map((raw) =>
      mapRawGooglePlace(raw, params.lat, params.lng)
    );

    searchCache.set(cacheKey, {
      value: places,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return { places, providerStatus: status };
  } catch {
    return {
      places: [],
      providerStatus: {
        available: false,
        status: 'provider_error',
        message: 'Could not reach Google Places API. Check network connectivity.',
      },
    };
  }
}

export async function getLivePlaceDetails(
  googlePlaceId: string,
  userLat?: number,
  userLng?: number
): Promise<{
  place: Place | null;
  providerStatus: ProviderStatus['places'];
}> {
  const status = getPlacesProviderStatus();
  if (!status.available) {
    return { place: null, providerStatus: status };
  }

  const cacheKey = `${googlePlaceId}:${userLat ?? ''}:${userLng ?? ''}`;
  const cached = detailsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { place: cached.value, providerStatus: status };
  }

  try {
    const response = await fetch(
      `${PLACES_API_BASE}/places/${encodeURIComponent(googlePlaceId)}`,
      {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': env.googlePlacesApiKey,
          'X-Goog-FieldMask': DETAILS_FIELD_MASK,
        },
      }
    );

    if (!response.ok) {
      const text = await response.text();
      return {
        place: null,
        providerStatus: handleGoogleErrorResponse(response.status, text),
      };
    }

    const raw = (await response.json()) as Record<string, unknown>;
    const place = mapRawGooglePlace(raw, userLat, userLng);

    detailsCache.set(cacheKey, {
      value: place,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return { place, providerStatus: status };
  } catch {
    return {
      place: null,
      providerStatus: {
        available: false,
        status: 'provider_error',
        message: 'Could not load place details from Google Places API.',
      },
    };
  }
}

export async function fetchGooglePlacePhoto(
  photoName: string,
  maxWidthPx = 900
): Promise<Response | null> {
  const status = getPlacesProviderStatus();
  if (!status.available) return null;

  // Validate photoName format: places/{placeId}/photos/{photoId}
  if (!/^places\/[^/]+\/photos\/[^/]+$/.test(photoName)) {
    return null;
  }

  const safeWidth = Math.min(Math.max(Number(maxWidthPx) || 900, 100), 1600);
  const url = `${PLACES_API_BASE}/${photoName}/media?maxWidthPx=${safeWidth}`;

  return fetch(url, {
    headers: {
      'X-Goog-Api-Key': env.googlePlacesApiKey,
    },
  });
}
