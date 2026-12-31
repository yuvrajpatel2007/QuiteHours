import { z } from 'zod';

export const quietnessLevelSchema = z.enum([
  'very_quiet',
  'peaceful',
  'moderate',
  'lively',
]);

export const activityTypeSchema = z.enum([
  'studying',
  'working',
  'reading',
  'relaxing',
  'alone_time',
  'meeting_friends',
  'dating',
  'family_outings',
  'nature_walks',
]);

export const timePeriodSchema = z.enum([
  'morning',
  'afternoon',
  'evening',
  'night',
]);

export const placeCategorySchema = z.enum([
  'cafe',
  'restaurant',
  'park',
  'library',
  'study_space',
  'shopping',
  'public_space',
  'other',
]);

export const placeSearchSchema = z.object({
  query: z.string().trim().max(200).optional(),
  category: placeCategorySchema.optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusMeters: z.coerce.number().min(200).max(50000).default(5000),
  city: z.string().trim().max(120).optional(),
  quietness: quietnessLevelSchema.optional(),
  activity: activityTypeSchema.optional(),
  openNow: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
});

export const createQuietnessReportSchema = z.object({
  googlePlaceId: z.string().trim().min(3).max(200),
  placeName: z.string().trim().min(1).max(200).optional(),
  placeAddress: z.string().trim().max(300).optional(),
  quietnessLevel: quietnessLevelSchema,
  activityType: activityTypeSchema,
  timePeriod: timePeriodSchema,
  reportText: z
    .string()
    .trim()
    .min(5, 'Please share a brief note (at least 5 characters).')
    .max(600, 'Report must be 600 characters or fewer.'),
});

export const addFavouriteSchema = z.object({
  googlePlaceId: z.string().trim().min(3).max(200),
  placeName: z.string().trim().min(1).max(200),
  placeAddress: z.string().trim().max(300).default(''),
  category: placeCategorySchema.default('other'),
  photoUrl: z.string().url().nullable().optional(),
  googleMapsUri: z.string().url().optional(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(100).nullable().optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.')
    .nullable()
    .optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

export const updatePreferencesSchema = z.object({
  preferredQuietness: quietnessLevelSchema.optional(),
  preferredActivities: z.array(activityTypeSchema).max(9).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  backgroundEffects: z.boolean().optional(),
  privacyPublicReports: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
});

export const aiNaturalSearchSchema = z.object({
  query: z.string().trim().min(2).max(300),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  city: z.string().trim().max(120).optional(),
});

export const aiSummarizeReviewsSchema = z.object({
  placeName: z.string().trim().min(1).max(200),
  reviews: z
    .array(
      z.object({
        authorName: z.string(),
        rating: z.number(),
        text: z.string(),
      })
    )
    .min(1)
    .max(10),
});
