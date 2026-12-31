'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Clock,
  ExternalLink,
  Heart,
  ImageOff,
  MapPin,
  Navigation,
  Phone,
  Share2,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import {
  ACTIVITIES,
  QUIETNESS_LEVELS,
  type ActivityType,
  type Place,
  type ProviderStatus,
  type QuietnessLevel,
  type QuietnessReport,
  type QuietnessSummary,
  type TimePeriod,
} from '@quitehours/shared';
import { useApp } from '@/context/AppContext';
import { apiClient, resolveBackendAssetUrl } from '@/lib/api';
import { ProviderBanner } from '@/components/ProviderBanner';

export default function PlaceDetailsPage() {
  const params = useParams<{ placeId: string }>();
  const placeId = decodeURIComponent(params.placeId);
  const { user, location, addRecentlyViewed } = useApp();

  const [place, setPlace] = useState<Place | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus['places'] | null>(null);
  const [summary, setSummary] = useState<QuietnessSummary | null>(null);
  const [reports, setReports] = useState<QuietnessReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavourite, setIsFavourite] = useState(false);

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Quietness report form state
  const [reportQuietness, setReportQuietness] = useState<QuietnessLevel>('peaceful');
  const [reportActivity, setReportActivity] = useState<ActivityType>('studying');
  const [reportPeriod, setReportPeriod] = useState<TimePeriod>('morning');
  const [reportText, setReportText] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      apiClient.getPlaceDetails(placeId, location.lat, location.lng),
      apiClient.getQuietnessReports(placeId),
    ])
      .then(([detailsRes, quietRes]) => {
        if (!active) return;
        setPlace(detailsRes.place);
        setProviderStatus(detailsRes.providerStatus);
        setSummary(quietRes.summary);
        setReports(quietRes.reports);
        if (detailsRes.place) {
          addRecentlyViewed(detailsRes.place);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [placeId, location.lat, location.lng, addRecentlyViewed]);

  useEffect(() => {
    if (!user) return;
    apiClient
      .getFavourites()
      .then((res) =>
        setIsFavourite(res.favourites.some((f) => f.googlePlaceId === placeId))
      )
      .catch(() => {});
  }, [user, placeId]);

  async function handleToggleFavourite() {
    if (!user) {
      alert('Please sign in to save places.');
      return;
    }
    if (!place) return;
    try {
      if (isFavourite) {
        await apiClient.removeFavourite(place.googlePlaceId);
        setIsFavourite(false);
      } else {
        await apiClient.addFavourite({
          googlePlaceId: place.googlePlaceId,
          placeName: place.name,
          placeAddress: place.formattedAddress,
          category: place.category,
          photoUrl: place.photos[0]?.url ?? null,
          googleMapsUri: place.googleMapsUri,
        });
        setIsFavourite(true);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update favourite.');
    }
  }

  async function handleShare() {
    const shareUrl = window.location.href;
    if (navigator.share) {
      await navigator.share({
        title: place?.name ?? 'QuiteHours Place',
        url: shareUrl,
      }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(shareUrl);
      alert('Place link copied to clipboard!');
    }
  }

  async function handleSummarizeReviews() {
    if (!place?.reviews?.length) return;
    setAiLoading(true);
    try {
      const res = await apiClient.aiSummarizeReviews({
        placeName: place.name,
        reviews: place.reviews.map((r) => ({
          authorName: r.authorName,
          rating: r.rating,
          text: r.text,
        })),
      });
      setAiSummary(res.summary);
    } catch {
      setAiSummary('Unable to summarize reviews right now.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setReportMessage('Please sign in to submit a quietness report.');
      return;
    }
    setSubmittingReport(true);
    setReportMessage(null);

    try {
      const res = await apiClient.submitQuietnessReport({
        googlePlaceId: placeId,
        placeName: place?.name,
        placeAddress: place?.formattedAddress,
        quietnessLevel: reportQuietness,
        activityType: reportActivity,
        timePeriod: reportPeriod,
        reportText,
      });
      setReports((prev) => [res.report, ...prev]);
      setSummary(res.summary);
      setReportText('');
      setReportMessage('Thank you! Your quietness report has been saved.');
    } catch (err) {
      setReportMessage(
        err instanceof Error ? err.message : 'Could not submit report.'
      );
    } finally {
      setSubmittingReport(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#5A6660]">
        Loading place details...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <ProviderBanner status={providerStatus} />

      {place ? (
        <>
          {/* Header & Actions */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-forest dark:text-[#F2F4F1] sm:text-3xl">
                {place.name}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-[#5A6660] dark:text-[#A8B5AE]">
                <MapPin className="h-4 w-4 shrink-0" />
                {place.formattedAddress}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                {place.rating !== undefined && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 font-medium shadow-sm dark:bg-[#19211D]">
                    <Star className="h-3.5 w-3.5 fill-[#B07D4F] text-[#B07D4F]" />
                    {place.rating.toFixed(1)} ({place.userRatingCount ?? 0} reviews)
                  </span>
                )}
                {place.openingHours?.openNow !== undefined && (
                  <span
                    className={`rounded-full px-3 py-1 font-medium text-white ${
                      place.openingHours.openNow ? 'bg-forest' : 'bg-[#5A6660]'
                    }`}
                  >
                    {place.openingHours.openNow ? 'Open now' : 'Closed'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={place.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white hover:bg-forest-hover"
              >
                <Navigation className="h-4 w-4" />
                Directions
              </a>
              <button
                type="button"
                onClick={handleToggleFavourite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DFD7] bg-white px-4 py-2.5 text-sm font-medium dark:border-[#2D3A33] dark:bg-[#19211D]"
              >
                <Heart
                  className={`h-4 w-4 ${isFavourite ? 'fill-current text-[#B4433A]' : ''}`}
                />
                {isFavourite ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DFD7] bg-white px-4 py-2.5 text-sm font-medium dark:border-[#2D3A33] dark:bg-[#19211D]"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
            </div>
          </div>

          {/* Photo Gallery with Author Attributions */}
          <section className="space-y-2">
            {place.photos.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {place.photos.map((photo) => (
                  <figure
                    key={photo.name}
                    className="overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white dark:border-[#2D3A33] dark:bg-[#19211D]"
                  >
                    <img
                      src={resolveBackendAssetUrl(photo.url)}
                      alt={place.name}
                      className="h-48 w-full object-cover"
                    />
                    {photo.authorAttributions.length > 0 && (
                      <figcaption className="px-3 py-1.5 text-[11px] text-[#5A6660] dark:text-[#A8B5AE]">
                        Photo by{' '}
                        {photo.authorAttributions
                          .map((a) => a.displayName)
                          .join(', ')}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E2DFD7] bg-cream-muted text-sm text-[#5A6660] dark:border-[#2D3A33] dark:bg-[#212B26] dark:text-[#A8B5AE]">
                <ImageOff className="h-7 w-7 opacity-60" />
                <span>Photo unavailable</span>
              </div>
            )}
          </section>

          {/* Info Grid */}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-[#E2DFD7] bg-white p-5 dark:border-[#2D3A33] dark:bg-[#19211D]">
              <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
                Hours &amp; Contact
              </h2>
              {place.nationalPhoneNumber && (
                <p className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-sage" />
                  {place.nationalPhoneNumber}
                </p>
              )}
              <a
                href={place.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline dark:text-[#52B788]"
              >
                <ExternalLink className="h-4 w-4" />
                View on Google Maps
              </a>
              {place.openingHours?.weekdayDescriptions && (
                <div className="space-y-1 pt-2 text-xs text-[#5A6660] dark:text-[#A8B5AE]">
                  <p className="flex items-center gap-1.5 font-medium text-[#1C2420] dark:text-[#F2F4F1]">
                    <Clock className="h-3.5 w-3.5" /> Opening Hours
                  </p>
                  {place.openingHours.weekdayDescriptions.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E2DFD7] bg-white p-5 dark:border-[#2D3A33] dark:bg-[#19211D]">
              <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
                Facilities &amp; Reviews
              </h2>
              {place.facilities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {place.facilities.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg bg-cream-muted px-3 py-1 text-xs dark:bg-[#212B26]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
                  No facility metadata reported by Google Places.
                </p>
              )}

              {place.reviews && place.reviews.length > 0 && (
                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSummarizeReviews}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-forest px-3 py-1.5 text-xs font-medium text-forest hover:bg-sage-soft/30 dark:border-[#52B788] dark:text-[#52B788]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiLoading ? 'Summarizing...' : 'Summarize Reviews with AI'}
                  </button>
                  {aiSummary && (
                    <p className="rounded-xl bg-sage-soft/30 p-3 text-xs leading-relaxed dark:bg-[#25332B]">
                      {aiSummary}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-6 text-sm text-[#5A6660] dark:border-[#2D3A33] dark:bg-[#19211D] dark:text-[#A8B5AE]">
          Live details for Google Place ID <code>{placeId}</code> are unavailable until Google
          Places API billing is active. Community quietness reports below are still available.
        </div>
      )}

      {/* Community Quietness Section */}
      <section className="space-y-6 rounded-2xl border border-[#E2DFD7] bg-white p-6 dark:border-[#2D3A33] dark:bg-[#19211D]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-forest dark:text-[#52B788]">
              <Volume2 className="h-5 w-5" />
              Community Quietness Reports
            </h2>
            <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
              Community feedback from visitors — not real-time decibel measurements.
            </p>
          </div>

          {summary && summary.level && (
            <div className="flex items-center gap-3 rounded-xl bg-cream-muted px-4 py-2 dark:bg-[#212B26]">
              <div>
                <p className="text-sm font-bold text-forest dark:text-[#52B788]">
                  {QUIETNESS_LEVELS[summary.level].label}
                </p>
                <p className="text-[11px] text-[#5A6660] dark:text-[#A8B5AE]">
                  {summary.reportCount} report(s) · {summary.confidence} confidence
                </p>
              </div>
            </div>
          )}
        </div>

        {summary && Object.keys(summary.byTimePeriod).length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['morning', 'afternoon', 'evening', 'night'] as TimePeriod[]).map(
              (period) => {
                const item = summary.byTimePeriod[period];
                return (
                  <div
                    key={period}
                    className="rounded-xl border border-[#E2DFD7] p-3 text-xs dark:border-[#2D3A33]"
                  >
                    <p className="font-semibold capitalize">{period}</p>
                    <p className="mt-1 text-[#5A6660] dark:text-[#A8B5AE]">
                      {item
                        ? `${QUIETNESS_LEVELS[item.level].label} (${item.reportCount})`
                        : 'No reports yet'}
                    </p>
                  </div>
                );
              }
            )}
          </div>
        )}

        {/* Submit Quietness Report */}
        <form onSubmit={handleSubmitReport} className="space-y-4 border-t border-[#E2DFD7] pt-5 dark:border-[#2D3A33]">
          <h3 className="text-sm font-semibold">Share Your Quietness Experience</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={reportQuietness}
              onChange={(e) => setReportQuietness(e.target.value as QuietnessLevel)}
              className="rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-xs dark:border-[#2D3A33] dark:bg-[#121714]"
            >
              {Object.values(QUIETNESS_LEVELS).map((q) => (
                <option key={q.level} value={q.level}>
                  {q.label}
                </option>
              ))}
            </select>

            <select
              value={reportActivity}
              onChange={(e) => setReportActivity(e.target.value as ActivityType)}
              className="rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-xs dark:border-[#2D3A33] dark:bg-[#121714]"
            >
              {Object.values(ACTIVITIES).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>

            <select
              value={reportPeriod}
              onChange={(e) => setReportPeriod(e.target.value as TimePeriod)}
              className="rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-xs dark:border-[#2D3A33] dark:bg-[#121714]"
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
          </div>

          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            rows={3}
            required
            placeholder='Example: "This cafe is peaceful in the morning but crowded in the evening."'
            className="w-full rounded-xl border border-[#E2DFD7] bg-cream p-3 text-sm outline-none focus:border-forest dark:border-[#2D3A33] dark:bg-[#121714]"
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              disabled={submittingReport}
              className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white hover:bg-forest-hover disabled:opacity-60"
            >
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
            {reportMessage && (
              <p className="text-xs text-forest dark:text-[#52B788]">{reportMessage}</p>
            )}
          </div>
        </form>

        {/* Report List */}
        <div className="space-y-3 border-t border-[#E2DFD7] pt-5 dark:border-[#2D3A33]">
          {reports.length === 0 ? (
            <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
              No community reports for this place yet. Be the first to share!
            </p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-[#E2DFD7] p-3.5 text-sm dark:border-[#2D3A33]"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-forest dark:text-[#52B788]">
                    {QUIETNESS_LEVELS[r.quietnessLevel].label}
                  </span>
                  <span className="text-[#5A6660] dark:text-[#A8B5AE]">
                    · {ACTIVITIES[r.activityType]?.label ?? r.activityType} ·{' '}
                    <span className="capitalize">{r.timePeriod}</span>
                  </span>
                </div>
                <p className="mt-1.5 text-sm">{r.reportText}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
