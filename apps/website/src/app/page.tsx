'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  Clock,
  Star,
} from 'lucide-react';
import {
  ACTIVITIES,
  BRAND_TAGLINE,
  PLACE_CATEGORIES,
  QUIETNESS_LEVELS,
  type ActivityType,
  type Place,
  type PlaceCategory,
  type ProviderStatus,
  type QuietnessLevel,
} from '@quitehours/shared';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { ProviderBanner } from '@/components/ProviderBanner';
import { PlaceListCard } from '@/components/PlaceListCard';
import { PlaceMapPanel } from '@/components/PlaceMapPanel';

type SortOption = 'recommended' | 'rating' | 'distance';

export default function HomePage() {
  const {
    user,
    location,
    setManualCity,
    requestGpsLocation,
    locationError,
    recentlyViewed,
  } = useApp();

  // Search & filter state
  const [query, setQuery] = useState('');
  const [cityInput, setCityInput] = useState(location.city ?? '');
  const [useAiSearch, setUseAiSearch] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | ''>('');
  const [selectedQuietness, setSelectedQuietness] = useState<QuietnessLevel | ''>('');
  const [selectedActivity, setSelectedActivity] = useState<ActivityType | ''>('');
  const [openNow, setOpenNow] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  // Data state
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    apiClient
      .getProviderStatus()
      .then(setProviderStatus)
      .catch(() => setProviderStatus(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    apiClient
      .getFavourites()
      .then((res) =>
        setFavouriteIds(new Set(res.favourites.map((f) => f.googlePlaceId)))
      )
      .catch(() => {});
  }, [user]);

  const executeSearch = useCallback(
    async (overrides?: {
      query?: string;
      city?: string;
      category?: PlaceCategory | '';
      quietness?: QuietnessLevel | '';
      openNow?: boolean;
      useAi?: boolean;
      lat?: number;
      lng?: number;
    }) => {
      const q = overrides?.query ?? query;
      const city = overrides?.city ?? (cityInput.trim() || location.city || '');
      const cat = overrides?.category ?? selectedCategory;
      const quiet = overrides?.quietness ?? selectedQuietness;
      const open = overrides?.openNow ?? openNow;
      const ai = overrides?.useAi ?? (useAiSearch && q.trim().length > 0);
      const lat = overrides?.lat ?? location.lat;
      const lng = overrides?.lng ?? location.lng;

      if (!q.trim() && !city && lat === undefined && !cat) {
        return;
      }

      setLoading(true);
      setError(null);
      setAiExplanation(null);
      setHasSearched(true);

      try {
        if (ai && q.trim()) {
          const res = await apiClient.aiNaturalSearch({
            query: q.trim(),
            lat,
            lng,
            city: city || undefined,
          });
          setPlaces(res.places);
          setSelectedPlace(res.places[0] ?? null);
          setProviderStatus((prev) =>
            prev ? { ...prev, places: res.providerStatus } : prev
          );
          setAiExplanation(res.explanation);
        } else {
          const res = await apiClient.searchPlaces({
            query: q.trim() || undefined,
            category: cat || undefined,
            quietness: quiet || undefined,
            openNow: open || undefined,
            city: city || undefined,
            lat,
            lng,
          });
          setPlaces(res.places);
          setSelectedPlace(res.places[0] ?? null);
          setProviderStatus((prev) =>
            prev ? { ...prev, places: res.providerStatus } : prev
          );
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the backend server. Please verify the API is running.'
        );
      } finally {
        setLoading(false);
      }
    },
    [query, cityInput, location.city, location.lat, location.lng, selectedCategory, selectedQuietness, openNow, useAiSearch]
  );

  // When GPS coordinates are acquired, auto-search nearby places
  useEffect(() => {
    if (location.lat !== undefined && location.lng !== undefined) {
      executeSearch({
        lat: location.lat,
        lng: location.lng,
        category: selectedCategory,
        useAi: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.lat, location.lng]);

  const filteredAndSortedPlaces = useMemo(() => {
    let list = places;
    if (minRating > 0) {
      list = list.filter((p) => (p.rating ?? 0) >= minRating);
    }
    if (sortBy === 'rating') {
      list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else if (sortBy === 'distance') {
      list = [...list].sort(
        (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
      );
    }
    return list;
  }, [places, minRating, sortBy]);

  function handleClearFilters() {
    setSelectedCategory('');
    setSelectedQuietness('');
    setSelectedActivity('');
    setOpenNow(false);
    setMinRating(0);
    setSortBy('recommended');
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cityInput.trim()) {
      setManualCity(cityInput.trim());
    }
    executeSearch({
      city: cityInput.trim() || location.city || '',
    });
  }

  async function handleToggleFavourite(place: Place) {
    if (!user) {
      alert('Please sign in to save places to your favourites.');
      return;
    }
    const isFav = favouriteIds.has(place.googlePlaceId);
    try {
      if (isFav) {
        await apiClient.removeFavourite(place.googlePlaceId);
        setFavouriteIds((prev) => {
          const next = new Set(prev);
          next.delete(place.googlePlaceId);
          return next;
        });
      } else {
        await apiClient.addFavourite({
          googlePlaceId: place.googlePlaceId,
          placeName: place.name,
          placeAddress: place.formattedAddress,
          category: place.category,
          photoUrl: place.photos[0]?.url ?? null,
          googleMapsUri: place.googleMapsUri,
        });
        setFavouriteIds((prev) => new Set(prev).add(place.googlePlaceId));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update favourite.');
    }
  }

  const activeHeading =
    location.city || cityInput.trim()
      ? `${location.city || cityInput.trim()}`
      : location.source === 'gps'
      ? 'Places Near You'
      : 'Discover Peaceful Places';

  return (
    <div className="bg-[#FBF5EE] dark:bg-[#17100C]">
      {/* Top Roasted-Coffee Search Bar Strip (matching reference Image 2) */}
      <div className="border-b border-[#4A2E20] bg-[#2C1A12] pb-5 pt-2 dark:border-[#3D2D24] dark:bg-[#140D0A]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-2 rounded-2xl bg-[#FFFDF9] p-2 shadow-lg dark:bg-[#231914] lg:flex-row lg:items-center"
          >
            {/* City / Location Input */}
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 dark:border-[#3D2D24] dark:bg-[#17100C] lg:max-w-[230px]">
              <MapPin className="h-4 w-4 shrink-0 text-[#A65D37]" />
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="City (e.g. London, Pune)"
                className="w-full bg-transparent text-sm text-[#2C1A12] outline-none placeholder:text-[#8C7060] dark:text-[#F7EFE7]"
              />
            </div>

            {/* Main Query Input */}
            <div className="flex flex-[2] items-center gap-2 rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 dark:border-[#3D2D24] dark:bg-[#17100C]">
              <Search className="h-4 w-4 shrink-0 text-[#73584A]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  useAiSearch
                    ? 'Search or ask: "Peaceful cafe for studying"'
                    : 'Search cafes, libraries, parks...'
                }
                className="w-full bg-transparent text-sm text-[#2C1A12] outline-none placeholder:text-[#8C7060] dark:text-[#F7EFE7]"
              />
              <button
                type="button"
                onClick={() => setUseAiSearch((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  useAiSearch
                    ? 'bg-[#EDE0D1] text-[#4A2E20] dark:bg-[#35261E] dark:text-[#E6B88A]'
                    : 'text-[#73584A] hover:bg-[#F3E9DD]'
                }`}
                title="Toggle AI natural-language query parsing"
              >
                <Sparkles className="h-3 w-3" />
                AI {useAiSearch ? 'On' : 'Off'}
              </button>
            </div>

            {/* Activity Selector */}
            <select
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value as ActivityType | '')}
              className="rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 text-sm text-[#2C1A12] outline-none dark:border-[#3D2D24] dark:bg-[#17100C] dark:text-[#F7EFE7]"
            >
              <option value="">Any purpose</option>
              {Object.values(ACTIVITIES).map((act) => (
                <option key={act.id} value={act.id}>
                  {act.label}
                </option>
              ))}
            </select>

            {/* GPS Button */}
            <button
              type="button"
              onClick={requestGpsLocation}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4D5C5] bg-[#F3E9DD] px-3.5 py-2.5 text-xs font-semibold text-[#4A2E20] transition hover:bg-[#EDE0D1] dark:border-[#3D2D24] dark:bg-[#2E211B] dark:text-[#F7EFE7]"
            >
              <Compass className="h-4 w-4 text-[#A65D37]" />
              Near me
            </button>

            {/* Search CTA */}
            <button
              type="submit"
              className="rounded-xl bg-[#A65D37] px-7 py-2.5 text-sm font-semibold text-[#FBF5EE] transition hover:bg-[#8E4D2B]"
            >
              Search
            </button>
          </form>

          {locationError && (
            <p className="mt-2 text-xs text-[#F0C28C]">{locationError}</p>
          )}
        </div>
      </div>

      {/* Main 3-Column Workspace: Left Details/Filters | Middle Place List | Right Map */}
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {providerStatus && !providerStatus.places.available && (
          <div className="mb-5">
            <ProviderBanner status={providerStatus.places} />
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr_360px] xl:grid-cols-[270px_1fr_400px]">
          {/* LEFT COLUMN: Filter Results & Quietness Details */}
          <aside className="h-fit space-y-5 rounded-2xl border border-[#E4D5C5] bg-[#FFFDF9] p-5 shadow-sm dark:border-[#3D2D24] dark:bg-[#231914] lg:sticky lg:top-20">
            <div className="flex items-center justify-between border-b border-[#E4D5C5] pb-3 dark:border-[#3D2D24]">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#2C1A12] dark:text-[#F7EFE7]">
                <SlidersHorizontal className="h-4 w-4 text-[#A65D37]" />
                Filter results
              </h2>
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-[#A65D37] hover:underline"
              >
                Clear all
              </button>
            </div>

            {/* Quietness Preference */}
            <div className="space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#4A2E20] dark:text-[#E6B88A]">
                <Volume2 className="h-3.5 w-3.5 text-[#A65D37]" />
                Quietness Level
              </p>
              <div className="space-y-1.5">
                {Object.values(QUIETNESS_LEVELS).map((q) => {
                  const active = selectedQuietness === q.level;
                  return (
                    <button
                      key={q.level}
                      type="button"
                      onClick={() => {
                        const next = active ? '' : q.level;
                        setSelectedQuietness(next);
                        if (hasSearched) executeSearch({ quietness: next, useAi: false });
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                        active
                          ? 'border-[#A65D37] bg-[#F3E9DD] font-semibold text-[#2C1A12] dark:border-[#C67D52] dark:bg-[#2E211B] dark:text-[#F7EFE7]'
                          : 'border-[#E4D5C5] text-[#73584A] hover:bg-[#FBF5EE] dark:border-[#3D2D24] dark:text-[#C4B0A0] dark:hover:bg-[#2E211B]/50'
                      }`}
                    >
                      <span>{q.label}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: q.badgeColor }}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] leading-snug text-[#73584A] dark:text-[#C4B0A0]">
                Quietness scores come from community reports, not real-time decibel meters.
              </p>
            </div>

            {/* Categories */}
            <div className="space-y-2 border-t border-[#E4D5C5] pt-4 dark:border-[#3D2D24]">
              <p className="text-xs font-bold uppercase tracking-wide text-[#4A2E20] dark:text-[#E6B88A]">
                Place Type
              </p>
              <div className="space-y-1.5">
                {PLACE_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-1.5 py-1 text-xs text-[#4A2E20] hover:bg-[#FBF5EE] dark:text-[#DFCBB8] dark:hover:bg-[#2E211B]"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => {
                            const next = active ? '' : cat.id;
                            setSelectedCategory(next);
                            executeSearch({
                              category: next,
                              city: cityInput.trim() || location.city || undefined,
                              useAi: false,
                            });
                          }}
                          className="h-3.5 w-3.5 rounded border-[#C69C72] accent-[#A65D37]"
                        />
                        {cat.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Minimum Rating */}
            <div className="space-y-2 border-t border-[#E4D5C5] pt-4 dark:border-[#3D2D24]">
              <p className="text-xs font-bold uppercase tracking-wide text-[#4A2E20] dark:text-[#E6B88A]">
                Guest Rating
              </p>
              <div className="space-y-1.5">
                {[
                  { val: 4.5, label: '4.5+ Superb' },
                  { val: 4.0, label: '4.0+ Very Good' },
                  { val: 3.5, label: '3.5+ Good' },
                ].map((opt) => (
                  <label
                    key={opt.val}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-xs text-[#4A2E20] hover:bg-[#FBF5EE] dark:text-[#DFCBB8] dark:hover:bg-[#2E211B]"
                  >
                    <input
                      type="checkbox"
                      checked={minRating === opt.val}
                      onChange={() =>
                        setMinRating(minRating === opt.val ? 0 : opt.val)
                      }
                      className="h-3.5 w-3.5 rounded border-[#C69C72] accent-[#A65D37]"
                    />
                    <Star className="h-3 w-3 fill-[#A65D37] text-[#A65D37]" />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="space-y-2 border-t border-[#E4D5C5] pt-4 dark:border-[#3D2D24]">
              <p className="text-xs font-bold uppercase tracking-wide text-[#4A2E20] dark:text-[#E6B88A]">
                Availability
              </p>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#4A2E20] dark:text-[#DFCBB8]">
                <input
                  type="checkbox"
                  checked={openNow}
                  onChange={(e) => {
                    setOpenNow(e.target.checked);
                    if (hasSearched) {
                      executeSearch({ openNow: e.target.checked, useAi: false });
                    }
                  }}
                  className="h-3.5 w-3.5 rounded border-[#C69C72] accent-[#A65D37]"
                />
                Open now only
              </label>
            </div>
          </aside>

          {/* MIDDLE COLUMN: List of Places */}
          <section className="min-w-0 space-y-4">
            {/* Heading & Sort Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E4D5C5] pb-3 dark:border-[#3D2D24]">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#2C1A12] dark:text-[#F7EFE7]">
                  {activeHeading}
                </h1>
                <p className="mt-0.5 text-xs text-[#73584A] dark:text-[#C4B0A0]">
                  {loading
                    ? 'Searching live places...'
                    : hasSearched
                    ? `${filteredAndSortedPlaces.length} real place(s) found · ${BRAND_TAGLINE}`
                    : BRAND_TAGLINE}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#73584A] dark:text-[#C4B0A0]">Sort by</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-xl border border-[#E4D5C5] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#2C1A12] outline-none dark:border-[#3D2D24] dark:bg-[#231914] dark:text-[#F7EFE7]"
                >
                  <option value="recommended">Our picks</option>
                  <option value="rating">Highest rated</option>
                  <option value="distance">Nearest first</option>
                </select>
              </div>
            </div>

            {aiExplanation && (
              <div className="rounded-xl border border-[#C69C72]/50 bg-[#F3E9DD] px-4 py-2.5 text-xs text-[#4A2E20] dark:border-[#6E4D36] dark:bg-[#2E211B] dark:text-[#E6B88A]">
                <strong>Query interpretation:</strong> {aiExplanation}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[#A63D36]/40 bg-[#A63D36]/10 p-4 text-sm text-[#A63D36] dark:text-[#E06C65]">
                {error}
              </div>
            )}

            {/* Place Cards List */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-2xl border border-[#E4D5C5] bg-[#F3E9DD]/60 dark:border-[#3D2D24] dark:bg-[#231914]"
                  />
                ))}
              </div>
            ) : filteredAndSortedPlaces.length > 0 ? (
              <div className="space-y-4">
                {filteredAndSortedPlaces.map((place) => (
                  <PlaceListCard
                    key={place.googlePlaceId}
                    place={place}
                    isSelected={selectedPlace?.googlePlaceId === place.googlePlaceId}
                    isFavourite={favouriteIds.has(place.googlePlaceId)}
                    onSelect={setSelectedPlace}
                    onToggleFavourite={handleToggleFavourite}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#C69C72] bg-[#FFFDF9] p-10 text-center dark:border-[#3D2D24] dark:bg-[#231914]">
                <h3 className="text-base font-bold text-[#2C1A12] dark:text-[#F7EFE7]">
                  {hasSearched
                    ? 'No places matched your current filters'
                    : 'Start exploring quiet places around you'}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#73584A] dark:text-[#C4B0A0]">
                  {hasSearched
                    ? 'Try clearing a filter or searching another city or category.'
                    : 'Enter a city above, click "Near me", or choose a place category from the left panel to see real places and open them on the map.'}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {[
                    { id: 'cafe', label: 'Cafes' },
                    { id: 'library', label: 'Libraries' },
                    { id: 'park', label: 'Parks' },
                    { id: 'study_space', label: 'Study Spaces' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id as PlaceCategory);
                        executeSearch({
                          category: cat.id as PlaceCategory,
                          query: cat.id.replace('_', ' '),
                          city: cityInput.trim() || location.city || undefined,
                          useAi: false,
                        });
                      }}
                      className="rounded-full border border-[#C69C72] bg-[#F3E9DD] px-4 py-1.5 text-xs font-semibold text-[#4A2E20] transition hover:bg-[#A65D37] hover:text-[#FBF5EE] dark:border-[#6E4D36] dark:bg-[#2E211B] dark:text-[#F7EFE7]"
                    >
                      Explore {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recently Viewed Section */}
            {recentlyViewed.length > 0 && (
              <div className="space-y-3 pt-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#2C1A12] dark:text-[#F7EFE7]">
                  <Clock className="h-4 w-4 text-[#A65D37]" />
                  Recently Viewed Places
                </h2>
                <div className="space-y-3">
                  {recentlyViewed.slice(0, 3).map((place) => (
                    <PlaceListCard
                      key={`recent-${place.googlePlaceId}`}
                      place={place}
                      isSelected={selectedPlace?.googlePlaceId === place.googlePlaceId}
                      onSelect={setSelectedPlace}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT COLUMN: Sticky Interactive Map */}
          <PlaceMapPanel
            selectedPlace={selectedPlace}
            fallbackCity={location.city || cityInput}
            fallbackLat={location.lat}
            fallbackLng={location.lng}
          />
        </div>
      </div>
    </div>
  );
}
