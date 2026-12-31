'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Heart,
  ImageOff,
  MapPin,
  Star,
  Volume2,
} from 'lucide-react';
import {
  formatDistance,
  QUIETNESS_LEVELS,
  type Place,
} from '@quitehours/shared';
import { resolveBackendAssetUrl } from '@/lib/api';

interface PlaceListCardProps {
  place: Place;
  isSelected?: boolean;
  isFavourite?: boolean;
  onSelect?: (place: Place) => void;
  onToggleFavourite?: (place: Place) => void;
}

export function PlaceListCard({
  place,
  isSelected = false,
  isFavourite = false,
  onSelect,
  onToggleFavourite,
}: PlaceListCardProps) {
  const firstPhoto = place.photos[0];
  const quietMeta = place.quietness?.level
    ? QUIETNESS_LEVELS[place.quietness.level]
    : null;

  return (
    <article
      onClick={() => onSelect?.(place)}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-[#FFFDF9] transition dark:bg-[#231914] sm:flex-row ${
        isSelected
          ? 'border-[#A65D37] shadow-md ring-2 ring-[#A65D37]/20 dark:border-[#C67D52]'
          : 'border-[#E4D5C5] shadow-sm hover:border-[#C69C72] hover:shadow-md dark:border-[#3D2D24]'
      }`}
    >
      {/* Left: Photo */}
      <div className="relative h-44 w-full shrink-0 bg-[#F3E9DD] dark:bg-[#2E211B] sm:h-auto sm:w-52">
        {firstPhoto ? (
          <img
            src={resolveBackendAssetUrl(firstPhoto.url)}
            alt={place.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full min-h-[150px] w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-[#73584A] dark:text-[#C4B0A0]">
            <ImageOff className="h-6 w-6 opacity-60" />
            <span>Photo unavailable</span>
          </div>
        )}

        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavourite(place);
            }}
            aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            className="absolute right-2.5 top-2.5 rounded-full bg-[#FFFDF9]/90 p-2 text-[#4A2E20] shadow-sm backdrop-blur transition hover:scale-105 dark:bg-[#231914]/90 dark:text-[#F7EFE7]"
          >
            <Heart
              className={`h-4 w-4 ${isFavourite ? 'fill-[#A63D36] text-[#A63D36]' : ''}`}
            />
          </button>
        )}

        {place.photos.length > 0 && (
          <span className="absolute bottom-2.5 right-2.5 rounded-md bg-[#2C1A12]/75 px-2 py-0.5 text-[10px] font-medium text-[#FBF5EE]">
            1 / {place.photos.length}
          </span>
        )}
      </div>

      {/* Middle: Place Details */}
      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold leading-snug text-[#2C1A12] dark:text-[#F7EFE7]">
              {place.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {place.rating !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#2C1A12] px-2 py-0.5 font-semibold text-[#FBF5EE] dark:bg-[#C67D52] dark:text-[#17100C]">
                <Star className="h-3 w-3 fill-[#F0C28C] text-[#F0C28C] dark:fill-[#17100C] dark:text-[#17100C]" />
                {place.rating.toFixed(1)}
              </span>
            )}
            {place.userRatingCount !== undefined && (
              <span className="text-[#73584A] dark:text-[#C4B0A0]">
                ({place.userRatingCount.toLocaleString()} reviews)
              </span>
            )}
            <span className="rounded-full bg-[#F3E9DD] px-2 py-0.5 text-[11px] font-medium capitalize text-[#4A2E20] dark:bg-[#2E211B] dark:text-[#DFCBB8]">
              {place.category.replace('_', ' ')}
            </span>
          </div>

          <p className="flex items-start gap-1.5 text-xs text-[#73584A] dark:text-[#C4B0A0]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A65D37]" />
            <span className="line-clamp-2">
              {place.formattedAddress || 'Address unavailable'}
              {place.distanceKm !== undefined
                ? ` · ${formatDistance(place.distanceKm)} away`
                : ''}
            </span>
          </p>

          {place.facilities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {place.facilities.slice(0, 4).map((facility) => (
                <span
                  key={facility}
                  className="rounded-lg border border-[#E4D5C5] bg-[#FBF5EE] px-2 py-0.5 text-[11px] text-[#4A2E20] dark:border-[#3D2D24] dark:bg-[#2E211B] dark:text-[#DFCBB8]"
                >
                  {facility}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Quietness Status & Action */}
      <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-[#E4D5C5] bg-[#FAF4EC] p-4 dark:border-[#3D2D24] dark:bg-[#1E1510] sm:w-44 sm:flex-col sm:items-end sm:border-l sm:border-t-0">
        <div className="space-y-1 sm:text-right">
          {place.openingHours?.openNow !== undefined && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                place.openingHours.openNow
                  ? 'bg-[#EDE0D1] text-[#4A2E20] dark:bg-[#35261E] dark:text-[#E6B88A]'
                  : 'bg-[#E4D5C5]/60 text-[#73584A] dark:bg-[#2E211B] dark:text-[#C4B0A0]'
              }`}
            >
              <Clock className="h-3 w-3" />
              {place.openingHours.openNow ? 'Open now' : 'Closed'}
            </span>
          )}

          {quietMeta && place.quietness ? (
            <div className="pt-1">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#FBF5EE]"
                style={{ backgroundColor: quietMeta.badgeColor }}
              >
                <Volume2 className="h-3 w-3" />
                {quietMeta.label}
              </span>
              <p className="mt-0.5 text-[10px] text-[#73584A] dark:text-[#C4B0A0]">
                {place.quietness.reportCount} community report(s)
              </p>
            </div>
          ) : (
            <p className="pt-1 text-[11px] text-[#73584A] dark:text-[#C4B0A0]">
              No quietness reports yet
            </p>
          )}
        </div>

        <Link
          href={`/places/${encodeURIComponent(place.googlePlaceId)}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A65D37] px-4 py-2 text-xs font-semibold text-[#FBF5EE] transition hover:bg-[#8E4D2B] sm:w-full sm:justify-center"
        >
          View details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
