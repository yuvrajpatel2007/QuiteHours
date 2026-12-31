export type QuietnessLevel =
  | 'very_quiet'
  | 'peaceful'
  | 'moderate'
  | 'lively';

export type ActivityType =
  | 'studying'
  | 'working'
  | 'reading'
  | 'relaxing'
  | 'alone_time'
  | 'meeting_friends'
  | 'dating'
  | 'family_outings'
  | 'nature_walks';

export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export type PlaceCategory =
  | 'cafe'
  | 'restaurant'
  | 'park'
  | 'library'
  | 'study_space'
  | 'shopping'
  | 'public_space'
  | 'other';

export type ConfidenceLevel = 'none' | 'low' | 'medium' | 'high';

export interface PlacePhotoAttribution {
  displayName: string;
  uri?: string;
  photoUri?: string;
}

export interface PlacePhoto {
  name: string;
  /** Proxied backend URL so Google API key is never exposed to clients */
  url: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions: PlacePhotoAttribution[];
}

export interface PlaceOpeningHours {
  openNow?: boolean;
  weekdayDescriptions?: string[];
}

export interface QuietnessSummary {
  /** Average numeric score from 1 (Very Quiet) to 4 (Lively). Null when reportCount === 0 */
  averageScore: number | null;
  /** Mapped classification based on community reports. Null when reportCount === 0 */
  level: QuietnessLevel | null;
  reportCount: number;
  lastReportedAt: string | null;
  confidence: ConfidenceLevel;
  /** Breakdown by time period when available */
  byTimePeriod: Partial<
    Record<
      TimePeriod,
      {
        averageScore: number;
        level: QuietnessLevel;
        reportCount: number;
      }
    >
  >;
  /** Explicit disclaimer so community feedback is never confused with measured decibels */
  isCommunityFeedback: true;
}

export interface Place {
  googlePlaceId: string;
  name: string;
  formattedAddress: string;
  category: PlaceCategory;
  types: string[];
  location: {
    lat: number;
    lng: number;
  };
  rating?: number;
  userRatingCount?: number;
  openingHours?: PlaceOpeningHours;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri: string;
  directionsUrl: string;
  photos: PlacePhoto[];
  facilities: string[];
  distanceKm?: number;
  /** Only populated when community reports exist in Supabase */
  quietness: QuietnessSummary | null;
  reviews?: PlaceReview[];
}

export interface PlaceReview {
  authorName: string;
  rating: number;
  text: string;
  relativePublishTimeDescription?: string;
  publishTime?: string;
}

export interface QuietnessReport {
  id: string;
  userId: string;
  googlePlaceId: string;
  placeName?: string;
  quietnessLevel: QuietnessLevel;
  activityType: ActivityType;
  timePeriod: TimePeriod;
  reportText: string;
  reportedAt: string;
  authorUsername?: string;
}

export interface UserProfile {
  id: string;
  fullName: string | null;
  username: string | null;
  phoneNumber: string | null;
  email: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  preferredQuietness: QuietnessLevel;
  preferredActivities: ActivityType[];
  theme: 'light' | 'dark' | 'system';
  backgroundEffects: boolean;
  privacyPublicReports: boolean;
  notificationsEnabled: boolean;
  updatedAt: string;
}

export interface FavouritePlace {
  id: string;
  userId: string;
  googlePlaceId: string;
  placeName: string;
  placeAddress: string;
  category: PlaceCategory;
  photoUrl: string | null;
  googleMapsUri: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export type PlacesProviderStatusCode =
  | 'ready'
  | 'billing_required'
  | 'api_key_missing'
  | 'provider_error';

export interface ProviderStatus {
  places: {
    available: boolean;
    status: PlacesProviderStatusCode;
    message: string;
    setupGuideUrl?: string;
  };
  gemini: {
    available: boolean;
    message: string;
  };
  supabase: {
    available: boolean;
    message: string;
  };
}

export interface PlaceSearchParams {
  query?: string;
  category?: PlaceCategory;
  lat?: number;
  lng?: number;
  radiusMeters?: number;
  city?: string;
  quietness?: QuietnessLevel;
  activity?: ActivityType;
  openNow?: boolean;
}

export interface PlaceSearchResponse {
  places: Place[];
  providerStatus: ProviderStatus['places'];
  appliedFilters: PlaceSearchParams;
  totalCount: number;
}

export interface AiNaturalSearchResult {
  originalQuery: string;
  interpretedFilters: PlaceSearchParams;
  explanation: string;
  places: Place[];
  providerStatus: ProviderStatus['places'];
  aiPowered: boolean;
}
