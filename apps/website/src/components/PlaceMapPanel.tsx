'use client';

import Link from 'next/link';
import { ExternalLink, MapPin, Navigation, Star, Volume2 } from 'lucide-react';
import { QUIETNESS_LEVELS, type Place } from '@quitehours/shared';

interface PlaceMapPanelProps {
  selectedPlace: Place | null;
  fallbackCity?: string;
  fallbackLat?: number;
  fallbackLng?: number;
}

export function PlaceMapPanel({
  selectedPlace,
  fallbackCity,
  fallbackLat,
  fallbackLng,
}: PlaceMapPanelProps) {
  let embedUrl = '';
  let mapLabel = 'Explore the map';

  if (selectedPlace) {
    const { lat, lng } = selectedPlace.location;
    if (lat && lng) {
      embedUrl = `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
    } else {
      embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
        `${selectedPlace.name} ${selectedPlace.formattedAddress}`
      )}&z=15&output=embed`;
    }
    mapLabel = selectedPlace.name;
  } else if (fallbackLat !== undefined && fallbackLng !== undefined) {
    embedUrl = `https://maps.google.com/maps?q=${fallbackLat},${fallbackLng}&z=13&output=embed`;
    mapLabel = 'Current location area';
  } else if (fallbackCity?.trim()) {
    embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
      fallbackCity.trim()
    )}&z=13&output=embed`;
    mapLabel = fallbackCity.trim();
  }

  const quietMeta = selectedPlace?.quietness?.level
    ? QUIETNESS_LEVELS[selectedPlace.quietness.level]
    : null;

  return (
    <aside className="sticky top-20 flex h-[540px] flex-col overflow-hidden rounded-2xl border border-[#E4D5C5] bg-[#FFFDF9] shadow-sm dark:border-[#3D2D24] dark:bg-[#231914] lg:h-[calc(100vh-180px)] lg:min-h-[520px]">
      {/* Top Map Header */}
      <div className="flex items-center justify-between border-b border-[#E4D5C5] bg-[#F3E9DD] px-4 py-2.5 dark:border-[#3D2D24] dark:bg-[#2E211B]">
        <div className="flex min-w-0 items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-[#A65D37]" />
          <span className="truncate text-xs font-semibold text-[#2C1A12] dark:text-[#F7EFE7]">
            {mapLabel}
          </span>
        </div>
        {selectedPlace && (
          <a
            href={selectedPlace.googleMapsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#A65D37] hover:underline"
          >
            Open Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Live Map Embed */}
      <div className="relative flex-1 bg-[#F3E9DD] dark:bg-[#1E1510]">
        {embedUrl ? (
          <iframe
            key={embedUrl}
            title={`Map showing ${mapLabel}`}
            src={embedUrl}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-[#73584A] dark:text-[#C4B0A0]">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE0D1] text-[#A65D37] dark:bg-[#2E211B]">
              <MapPin className="h-6 w-6" />
            </div>
            <p className="font-semibold text-[#2C1A12] dark:text-[#F7EFE7]">
              Interactive Map Ready
            </p>
            <p className="mt-1 max-w-[240px] text-xs leading-relaxed">
              Enter a city, tap &ldquo;Use Current Location&rdquo;, or select any place
              from the middle list to view its exact location here.
            </p>
          </div>
        )}

        {/* Floating Bottom Card for Selected Place */}
        {selectedPlace && (
          <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-[#E4D5C5] bg-[#FFFDF9]/95 p-3 shadow-lg backdrop-blur dark:border-[#3D2D24] dark:bg-[#231914]/95">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2C1A12] dark:text-[#F7EFE7]">
                  {selectedPlace.name}
                </p>
                <p className="truncate text-[11px] text-[#73584A] dark:text-[#C4B0A0]">
                  {selectedPlace.formattedAddress}
                </p>
              </div>
              {selectedPlace.rating !== undefined && (
                <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-[#2C1A12] px-1.5 py-0.5 text-[11px] font-semibold text-[#FBF5EE]">
                  <Star className="h-3 w-3 fill-[#F0C28C] text-[#F0C28C]" />
                  {selectedPlace.rating.toFixed(1)}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              {quietMeta ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-[#FBF5EE]"
                  style={{ backgroundColor: quietMeta.badgeColor }}
                >
                  <Volume2 className="h-3 w-3" />
                  {quietMeta.label}
                </span>
              ) : (
                <span className="text-[10px] text-[#73584A] dark:text-[#C4B0A0]">
                  Community quietness: unrated
                </span>
              )}

              <div className="flex items-center gap-1.5">
                <a
                  href={selectedPlace.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E4D5C5] px-2.5 py-1 text-[11px] font-semibold text-[#4A2E20] hover:bg-[#F3E9DD] dark:border-[#3D2D24] dark:text-[#F7EFE7]"
                >
                  <Navigation className="h-3 w-3" />
                  Directions
                </a>
                <Link
                  href={`/places/${encodeURIComponent(selectedPlace.googlePlaceId)}`}
                  className="rounded-lg bg-[#A65D37] px-2.5 py-1 text-[11px] font-semibold text-[#FBF5EE] hover:bg-[#8E4D2B]"
                >
                  Details
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
