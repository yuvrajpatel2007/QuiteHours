import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createQuietnessReportSchema,
  placeSearchSchema,
} from './index.js';

test('placeSearchSchema parses valid query params with defaults', () => {
  const parsed = placeSearchSchema.parse({
    query: 'quiet cafe',
    lat: '12.97',
    lng: '77.59',
  });
  assert.equal(parsed.query, 'quiet cafe');
  assert.equal(parsed.radiusMeters, 5000);
});

test('createQuietnessReportSchema rejects short report text', () => {
  assert.throws(() =>
    createQuietnessReportSchema.parse({
      googlePlaceId: 'ChIJ12345',
      quietnessLevel: 'peaceful',
      activityType: 'studying',
      timePeriod: 'morning',
      reportText: 'ok',
    })
  );
});
