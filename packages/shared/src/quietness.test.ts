import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGoogleMapsDirectionsUrl,
  calculateDistanceKm,
  summarizeQuietnessReports,
} from './index.js';

test('summarizeQuietnessReports returns null when there are no reports', () => {
  assert.equal(summarizeQuietnessReports([]), null);
});

test('summarizeQuietnessReports aggregates score, confidence, and time periods', () => {
  const summary = summarizeQuietnessReports([
    {
      quietnessLevel: 'very_quiet',
      timePeriod: 'morning',
      reportedAt: '2026-12-20T08:00:00Z',
    },
    {
      quietnessLevel: 'peaceful',
      timePeriod: 'morning',
      reportedAt: '2026-12-21T09:00:00Z',
    },
    {
      quietnessLevel: 'lively',
      timePeriod: 'evening',
      reportedAt: '2026-12-22T19:00:00Z',
    },
  ]);

  assert.ok(summary !== null);
  assert.equal(summary.reportCount, 3);
  assert.equal(summary.confidence, 'medium');
  assert.equal(summary.isCommunityFeedback, true);
  assert.equal(summary.byTimePeriod.morning?.reportCount, 2);
  assert.equal(summary.byTimePeriod.evening?.level, 'lively');
});

test('calculateDistanceKm and buildGoogleMapsDirectionsUrl return valid outputs', () => {
  const dist = calculateDistanceKm(12.9716, 77.5946, 12.9716, 77.5946);
  assert.equal(dist, 0);

  const url = buildGoogleMapsDirectionsUrl(12.9716, 77.5946, 'ChIJ123');
  assert.ok(url.includes('destination_place_id=ChIJ123'));
});
