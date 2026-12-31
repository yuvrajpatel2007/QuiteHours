import {
  summarizeQuietnessReports,
  type Place,
  type QuietnessReport,
  type QuietnessSummary,
} from '@quitehours/shared';
import { getSupabasePublic } from './supabase.js';

interface DbQuietnessRow {
  id: string;
  user_id: string;
  google_place_id: string;
  place_name: string | null;
  quietness_level: QuietnessReport['quietnessLevel'];
  activity_type: QuietnessReport['activityType'];
  time_period: QuietnessReport['timePeriod'];
  report_text: string;
  reported_at: string;
}

function mapRow(row: DbQuietnessRow): QuietnessReport {
  return {
    id: row.id,
    userId: row.user_id,
    googlePlaceId: row.google_place_id,
    placeName: row.place_name ?? undefined,
    quietnessLevel: row.quietness_level,
    activityType: row.activity_type,
    timePeriod: row.time_period,
    reportText: row.report_text,
    reportedAt: row.reported_at,
  };
}

export async function getPlaceQuietness(googlePlaceId: string): Promise<{
  summary: QuietnessSummary | null;
  reports: QuietnessReport[];
}> {
  const supabase = getSupabasePublic();
  if (!supabase) {
    return { summary: null, reports: [] };
  }

  const { data, error } = await supabase
    .from('quietness_reports')
    .select(
      'id, user_id, google_place_id, place_name, quietness_level, activity_type, time_period, report_text, reported_at'
    )
    .eq('google_place_id', googlePlaceId)
    .order('reported_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    return { summary: null, reports: [] };
  }

  const reports = (data as DbQuietnessRow[]).map(mapRow);
  return {
    summary: summarizeQuietnessReports(reports),
    reports,
  };
}

export async function enrichPlacesWithQuietness(
  places: Place[]
): Promise<Place[]> {
  if (places.length === 0) return places;

  const supabase = getSupabasePublic();
  if (!supabase) return places;

  const placeIds = Array.from(new Set(places.map((p) => p.googlePlaceId)));
  const { data, error } = await supabase
    .from('quietness_reports')
    .select('google_place_id, quietness_level, time_period, reported_at')
    .in('google_place_id', placeIds);

  if (error || !data) return places;

  const grouped = new Map<
    string,
    Array<Pick<QuietnessReport, 'quietnessLevel' | 'timePeriod' | 'reportedAt'>>
  >();

  for (const row of data as Array<{
    google_place_id: string;
    quietness_level: QuietnessReport['quietnessLevel'];
    time_period: QuietnessReport['timePeriod'];
    reported_at: string;
  }>) {
    const list = grouped.get(row.google_place_id) ?? [];
    list.push({
      quietnessLevel: row.quietness_level,
      timePeriod: row.time_period,
      reportedAt: row.reported_at,
    });
    grouped.set(row.google_place_id, list);
  }

  return places.map((place) => {
    const reports = grouped.get(place.googlePlaceId);
    if (!reports || reports.length === 0) {
      return { ...place, quietness: null };
    }
    return {
      ...place,
      quietness: summarizeQuietnessReports(reports),
    };
  });
}
