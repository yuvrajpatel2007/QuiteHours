'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  PLACE_CATEGORIES,
  QUIETNESS_LEVELS,
  type Place,
  type PlaceCategory,
  type ProviderStatus,
  type QuietnessLevel,
} from '@quitehours/shared';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { PlaceListCard } from '@/components/PlaceListCard';
import { PlaceMapPanel } from '@/components/PlaceMapPanel';
import { ProviderBanner } from '@/components/ProviderBanner';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const { user, location } = useApp();

  const [query, setQuery] = useState(searchParams.get('query') ?? '');
  const [category, setCategory] = useState<PlaceCategory | ''>(
    (searchParams.get('category') as PlaceCategory) ?? ''
  );
  const [quietness, setQuietness] = useState<QuietnessLevel | ''>(
    (searchParams.get('quietness') as QuietnessLevel) ?? ''
  );
  const [openNow, setOpenNow] = useState(searchParams.get('openNow') === 'true');
  const [city, setCity] = useState(
    searchParams.get('city') ?? location.city ?? ''
  );

  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [providerStatus, setProviderStatus] = useState<ProviderStatus['places'] | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiClient
      .getFavourites()
      .then((res) =>
        setFavouriteIds(new Set(res.favourites.map((f) => f.googlePlaceId)))
      )
      .catch(() => {});
  }, [user]);

  async function runSearch(useAi = false) {
    setLoading(true);
    setError(null);
    setAiExplanation(null);

    try {
      const latParam = searchParams.get('lat');
      const lngParam = searchParams.get('lng');
      const lat = latParam ? Number(latParam) : location.lat;
      const lng = lngParam ? Number(lngParam) : location.lng;

      if (useAi && query.trim()) {
        const res = await apiClient.aiNaturalSearch({
          query: query.trim(),
          lat,
          lng,
          city: city.trim() || undefined,
        });
        setPlaces(res.places);
        setSelectedPlace(res.places[0] ?? null);
        setProviderStatus(res.providerStatus);
        setAiExplanation(res.explanation);
      } else {
        const res = await apiClient.searchPlaces({
          query: query.trim() || undefined,
          category: category || undefined,
          quietness: quietness || undefined,
          openNow: openNow || undefined,
          city: city.trim() || undefined,
          lat,
          lng,
        });
        setPlaces(res.places);
        setSelectedPlace(res.places[0] ?? null);
        setProviderStatus(res.providerStatus);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initialAi = searchParams.get('ai') === '1';
    if (
      searchParams.get('query') ||
      searchParams.get('category') ||
      searchParams.get('city') ||
      searchParams.get('lat')
    ) {
      runSearch(initialAi);
    } else {
      apiClient
        .getProviderStatus()
        .then((s) => setProviderStatus(s.places))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-[#E4D5C5] bg-[#FFFDF9] p-4 shadow-sm dark:border-[#3D2D24] dark:bg-[#231914]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(false);
          }}
          className="grid gap-3 md:grid-cols-5"
        >
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[#73584A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search places..."
              className="w-full rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#A65D37] dark:border-[#3D2D24] dark:bg-[#17100C]"
            />
          </div>

          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (optional)"
            className="rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 text-sm outline-none focus:border-[#A65D37] dark:border-[#3D2D24] dark:bg-[#17100C]"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PlaceCategory | '')}
            className="rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 text-sm outline-none dark:border-[#3D2D24] dark:bg-[#17100C]"
          >
            <option value="">All categories</option>
            {PLACE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={quietness}
            onChange={(e) => setQuietness(e.target.value as QuietnessLevel | '')}
            className="rounded-xl border border-[#E4D5C5] bg-[#FBF5EE] px-3 py-2.5 text-sm outline-none dark:border-[#3D2D24] dark:bg-[#17100C]"
          >
            <option value="">Any quietness</option>
            {Object.values(QUIETNESS_LEVELS).map((q) => (
              <option key={q.level} value={q.level}>
                {q.label}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-5">
            <label className="flex items-center gap-2 text-xs text-[#73584A] dark:text-[#C4B0A0]">
              <input
                type="checkbox"
                checked={openNow}
                onChange={(e) => setOpenNow(e.target.checked)}
                className="accent-[#A65D37]"
              />
              Open now only
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => runSearch(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#A65D37] px-4 py-2 text-xs font-semibold text-[#A65D37] hover:bg-[#F3E9DD]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Interpret
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A65D37] px-5 py-2 text-xs font-semibold text-[#FBF5EE] hover:bg-[#8E4D2B]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Apply Filters
              </button>
            </div>
          </div>
        </form>
      </div>

      <ProviderBanner status={providerStatus} />

      {aiExplanation && (
        <div className="rounded-xl border border-[#C69C72]/50 bg-[#F3E9DD] px-4 py-3 text-xs text-[#4A2E20] dark:border-[#6E4D36] dark:bg-[#2E211B] dark:text-[#E6B88A]">
          <strong>Query interpretation:</strong> {aiExplanation}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#A63D36]/40 bg-[#A63D36]/10 p-4 text-sm text-[#A63D36]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {loading ? (
            <p className="text-sm text-[#73584A]">Searching real places...</p>
          ) : places.length > 0 ? (
            places.map((place) => (
              <PlaceListCard
                key={place.googlePlaceId}
                place={place}
                isSelected={selectedPlace?.googlePlaceId === place.googlePlaceId}
                isFavourite={favouriteIds.has(place.googlePlaceId)}
                onSelect={setSelectedPlace}
                onToggleFavourite={handleToggleFavourite}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-[#C69C72] bg-[#FFFDF9] p-10 text-center text-sm text-[#73584A] dark:border-[#3D2D24] dark:bg-[#231914] dark:text-[#C4B0A0]">
              No places matched your search criteria. Try broadening your filters or entering a city.
            </div>
          )}
        </div>

        <PlaceMapPanel
          selectedPlace={selectedPlace}
          fallbackCity={city}
          fallbackLat={location.lat}
          fallbackLng={location.lng}
        />
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading search...</div>}>
      <SearchResultsContent />
    </Suspense>
  );
}
