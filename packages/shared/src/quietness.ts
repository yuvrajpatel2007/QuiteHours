import type {
  ActivityType,
  ConfidenceLevel,
  PlaceCategory,
  QuietnessLevel,
  QuietnessReport,
  QuietnessSummary,
  TimePeriod,
} from './types.js';

export interface QuietnessMeta {
  level: QuietnessLevel;
  score: number;
  label: string;
  shortDescription: string;
  badgeColor: string;
}

export const QUIETNESS_LEVELS: Record<QuietnessLevel, QuietnessMeta> = {
  very_quiet: {
    level: 'very_quiet',
    score: 1,
    label: 'Very Quiet',
    shortDescription: 'Whisper-quiet atmosphere, ideal for deep focus or solitude.',
    badgeColor: '#2C1A12',
  },
  peaceful: {
    level: 'peaceful',
    score: 2,
    label: 'Peaceful',
    shortDescription: 'Calm ambient sounds, comfortable for reading, working, or relaxing.',
    badgeColor: '#5C3A28',
  },
  moderate: {
    level: 'moderate',
    score: 3,
    label: 'Moderate',
    shortDescription: 'Balanced background chatter and steady foot traffic.',
    badgeColor: '#8C6244',
  },
  lively: {
    level: 'lively',
    score: 4,
    label: 'Lively',
    shortDescription: 'Energetic, social, and bustling with conversation.',
    badgeColor: '#B56E3D',
  },
};

export interface ActivityMeta {
  id: ActivityType;
  label: string;
  recommendedQuietness: QuietnessLevel[];
  suggestedCategories: PlaceCategory[];
  description: string;
}

export const ACTIVITIES: Record<ActivityType, ActivityMeta> = {
  studying: {
    id: 'studying',
    label: 'Studying',
    recommendedQuietness: ['very_quiet', 'peaceful'],
    suggestedCategories: ['library', 'study_space', 'cafe'],
    description: 'Low-distraction spots for focused learning.',
  },
  working: {
    id: 'working',
    label: 'Working',
    recommendedQuietness: ['very_quiet', 'peaceful', 'moderate'],
    suggestedCategories: ['cafe', 'study_space', 'library'],
    description: 'Comfortable seating and calm energy for remote work.',
  },
  reading: {
    id: 'reading',
    label: 'Reading',
    recommendedQuietness: ['very_quiet', 'peaceful'],
    suggestedCategories: ['library', 'park', 'cafe'],
    description: 'Serene corners to get lost in a book.',
  },
  relaxing: {
    id: 'relaxing',
    label: 'Relaxing',
    recommendedQuietness: ['very_quiet', 'peaceful'],
    suggestedCategories: ['park', 'cafe', 'public_space'],
    description: 'Unwind without sensory overload.',
  },
  alone_time: {
    id: 'alone_time',
    label: 'Spending time alone',
    recommendedQuietness: ['very_quiet', 'peaceful'],
    suggestedCategories: ['park', 'cafe', 'library'],
    description: 'Welcoming spaces to enjoy your own company.',
  },
  meeting_friends: {
    id: 'meeting_friends',
    label: 'Meeting friends',
    recommendedQuietness: ['moderate', 'lively', 'peaceful'],
    suggestedCategories: ['cafe', 'restaurant', 'park'],
    description: 'Great places to catch up and talk comfortably.',
  },
  dating: {
    id: 'dating',
    label: 'Dating',
    recommendedQuietness: ['peaceful', 'moderate'],
    suggestedCategories: ['restaurant', 'cafe', 'park'],
    description: 'Intimate ambiance where you can hear each other.',
  },
  family_outings: {
    id: 'family_outings',
    label: 'Family outings',
    recommendedQuietness: ['moderate', 'lively', 'peaceful'],
    suggestedCategories: ['park', 'restaurant', 'shopping'],
    description: 'Spacious, welcoming spots for all ages.',
  },
  nature_walks: {
    id: 'nature_walks',
    label: 'Nature walks',
    recommendedQuietness: ['very_quiet', 'peaceful'],
    suggestedCategories: ['park', 'public_space'],
    description: 'Green trails, gardens, and fresh air.',
  },
};

export const PLACE_CATEGORIES: Array<{
  id: PlaceCategory;
  label: string;
  googleIncludedTypes: string[];
}> = [
  { id: 'cafe', label: 'Cafes', googleIncludedTypes: ['cafe', 'coffee_shop'] },
  { id: 'restaurant', label: 'Restaurants', googleIncludedTypes: ['restaurant'] },
  { id: 'park', label: 'Parks', googleIncludedTypes: ['park', 'botanical_garden'] },
  { id: 'library', label: 'Libraries', googleIncludedTypes: ['library'] },
  { id: 'study_space', label: 'Study Spaces', googleIncludedTypes: ['library', 'university'] },
  { id: 'shopping', label: 'Shopping', googleIncludedTypes: ['shopping_mall', 'book_store'] },
  { id: 'public_space', label: 'Public Spaces', googleIncludedTypes: ['plaza', 'community_center'] },
  { id: 'other', label: 'Other Nearby', googleIncludedTypes: ['tourist_attraction'] },
];

export function scoreToQuietnessLevel(score: number): QuietnessLevel {
  if (score <= 1.5) return 'very_quiet';
  if (score <= 2.5) return 'peaceful';
  if (score <= 3.5) return 'moderate';
  return 'lively';
}

export function getConfidenceLevel(reportCount: number): ConfidenceLevel {
  if (reportCount <= 0) return 'none';
  if (reportCount < 3) return 'low';
  if (reportCount < 10) return 'medium';
  return 'high';
}

/**
 * Aggregates community quietness reports into a QuietnessSummary.
 * Returns null if there are no reports — never invents scores.
 */
export function summarizeQuietnessReports(
  reports: Pick<QuietnessReport, 'quietnessLevel' | 'timePeriod' | 'reportedAt'>[]
): QuietnessSummary | null {
  if (reports.length === 0) {
    return null;
  }

  let totalScore = 0;
  let latestTimestamp = reports[0].reportedAt;
  const periodBuckets: Partial<Record<TimePeriod, number[]>> = {};

  for (const report of reports) {
    const score = QUIETNESS_LEVELS[report.quietnessLevel].score;
    totalScore += score;

    if (report.reportedAt > latestTimestamp) {
      latestTimestamp = report.reportedAt;
    }

    const bucket = periodBuckets[report.timePeriod] ?? [];
    bucket.push(score);
    periodBuckets[report.timePeriod] = bucket;
  }

  const averageScore = Number((totalScore / reports.length).toFixed(2));
  const byTimePeriod: QuietnessSummary['byTimePeriod'] = {};

  for (const [period, scores] of Object.entries(periodBuckets) as Array<
    [TimePeriod, number[]]
  >) {
    const periodAvg = Number(
      (scores.reduce((sum, val) => sum + val, 0) / scores.length).toFixed(2)
    );
    byTimePeriod[period] = {
      averageScore: periodAvg,
      level: scoreToQuietnessLevel(periodAvg),
      reportCount: scores.length,
    };
  }

  return {
    averageScore,
    level: scoreToQuietnessLevel(averageScore),
    reportCount: reports.length,
    lastReportedAt: latestTimestamp,
    confidence: getConfidenceLevel(reports.length),
    byTimePeriod,
    isCommunityFeedback: true,
  };
}
