import type {
  AiNaturalSearchResult,
  FavouritePlace,
  NotificationItem,
  Place,
  PlaceReview,
  PlaceSearchParams,
  PlaceSearchResponse,
  ProviderStatus,
  QuietnessReport,
  QuietnessSummary,
  UserPreferences,
  UserProfile,
} from '@quitehours/shared';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
}

export function createQuiteHoursClient(options: ApiClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request<T>(
    path: string,
    init: RequestInit = {}
  ): Promise<T> {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body) {
      headers.set('Content-Type', 'application/json');
    }

    if (options.getAccessToken) {
      const token = await options.getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const errObj =
        typeof payload === 'object' && payload !== null
          ? (payload as Record<string, unknown>)
          : {};
      throw new ApiError(
        (errObj.message as string) || `Request failed with status ${res.status}`,
        res.status,
        errObj.code as string | undefined,
        errObj.details
      );
    }

    return payload as T;
  }

  return {
    getHealth: () =>
      request<{ ok: boolean; service: string; timestamp: string }>('/health'),

    getProviderStatus: () => request<ProviderStatus>('/status'),

    searchPlaces: (params: PlaceSearchParams) => {
      const qs = new URLSearchParams();
      if (params.query) qs.set('query', params.query);
      if (params.category) qs.set('category', params.category);
      if (params.lat !== undefined) qs.set('lat', String(params.lat));
      if (params.lng !== undefined) qs.set('lng', String(params.lng));
      if (params.radiusMeters !== undefined) {
        qs.set('radiusMeters', String(params.radiusMeters));
      }
      if (params.city) qs.set('city', params.city);
      if (params.quietness) qs.set('quietness', params.quietness);
      if (params.activity) qs.set('activity', params.activity);
      if (params.openNow !== undefined) qs.set('openNow', String(params.openNow));

      return request<PlaceSearchResponse>(`/places/search?${qs.toString()}`);
    },

    getNearbyPlaces: (params: Omit<PlaceSearchParams, 'query'>) => {
      const qs = new URLSearchParams();
      if (params.category) qs.set('category', params.category);
      if (params.lat !== undefined) qs.set('lat', String(params.lat));
      if (params.lng !== undefined) qs.set('lng', String(params.lng));
      if (params.radiusMeters !== undefined) {
        qs.set('radiusMeters', String(params.radiusMeters));
      }
      if (params.quietness) qs.set('quietness', params.quietness);
      if (params.activity) qs.set('activity', params.activity);
      return request<PlaceSearchResponse>(`/places/nearby?${qs.toString()}`);
    },

    getPlaceDetails: (googlePlaceId: string, lat?: number, lng?: number) => {
      const qs = new URLSearchParams();
      if (lat !== undefined) qs.set('lat', String(lat));
      if (lng !== undefined) qs.set('lng', String(lng));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return request<{
        place: Place | null;
        providerStatus: ProviderStatus['places'];
      }>(`/places/${encodeURIComponent(googlePlaceId)}${suffix}`);
    },

    getQuietnessReports: (googlePlaceId: string) =>
      request<{
        summary: QuietnessSummary | null;
        reports: QuietnessReport[];
      }>(`/quietness/${encodeURIComponent(googlePlaceId)}`),

    submitQuietnessReport: (input: {
      googlePlaceId: string;
      placeName?: string;
      placeAddress?: string;
      quietnessLevel: QuietnessReport['quietnessLevel'];
      activityType: QuietnessReport['activityType'];
      timePeriod: QuietnessReport['timePeriod'];
      reportText: string;
    }) =>
      request<{ report: QuietnessReport; summary: QuietnessSummary | null }>(
        '/quietness',
        {
          method: 'POST',
          body: JSON.stringify(input),
        }
      ),

    deleteQuietnessReport: (reportId: string) =>
      request<{ deleted: boolean }>(`/quietness/${encodeURIComponent(reportId)}`, {
        method: 'DELETE',
      }),

    getMyReports: () => request<{ reports: QuietnessReport[] }>('/quietness/me/all'),

    getFavourites: () => request<{ favourites: FavouritePlace[] }>('/favourites'),

    addFavourite: (input: {
      googlePlaceId: string;
      placeName: string;
      placeAddress?: string;
      category?: Place['category'];
      photoUrl?: string | null;
      googleMapsUri?: string;
    }) =>
      request<{ favourite: FavouritePlace }>('/favourites', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    removeFavourite: (googlePlaceId: string) =>
      request<{ removed: boolean }>(
        `/favourites/${encodeURIComponent(googlePlaceId)}`,
        { method: 'DELETE' }
      ),

    getProfile: () =>
      request<{ profile: UserProfile | null; preferences: UserPreferences | null }>(
        '/profile'
      ),

    updateProfile: (input: Partial<Pick<UserProfile, 'fullName' | 'username' | 'phoneNumber' | 'avatarUrl'>>) =>
      request<{ profile: UserProfile }>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    updatePreferences: (input: Partial<Omit<UserPreferences, 'userId' | 'updatedAt'>>) =>
      request<{ preferences: UserPreferences }>('/profile/preferences', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    getNotifications: () =>
      request<{ notifications: NotificationItem[] }>('/notifications'),

    markNotificationRead: (id: string) =>
      request<{ ok: boolean }>(`/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }),

    aiNaturalSearch: (input: {
      query: string;
      lat?: number;
      lng?: number;
      city?: string;
    }) =>
      request<AiNaturalSearchResult>('/ai/search', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    aiSummarizeReviews: (input: {
      placeName: string;
      reviews: Pick<PlaceReview, 'authorName' | 'rating' | 'text'>[];
    }) =>
      request<{ summary: string; aiPowered: boolean }>('/ai/summarize-reviews', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  };
}
