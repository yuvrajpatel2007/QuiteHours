'use client';

import Link from 'next/link';
import { Heart, MapPin, Star, Volume2, ImageOff } from 'lucide-react';
import {
  formatDistance,
  QUIETNESS_LEVELS,
  type Place,
} from '@quitehours/shared';
import { resolveBackendAssetUrl } from '@/lib/api';

interface PlaceCardProps {
  place: Place;
  isFavourite?: boolean;
  onToggleFavourite?: (place: Place) => void;
}

export function PlaceCard({
  place,
  isFavourite = false,
  onToggleFavourite,
}: PlaceCardProps) {
  const firstPhoto = place.photos[0];
  const quietMeta = place.quietness?.level
    ? QUIETNESS_LEVELS[place.quietness.level]
    : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4D5C5] bg-[#FFFDF9] shadow-sm transition hover:border-[#C69C72] hover:shadow-md dark:border-[#3D2D24] dark:bg-[#231914]">
      <div className="relative aspect-[16/10] w-full bg-[#F3E9DD] dark:bg-[#2E211B]">
        {firstPhoto ? (
          <img
            src={resolveBackendAssetUrl(firstPhoto.url)}
            alt={place.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-[#73584A] dark:text-[#C4B0A0]">
            <ImageOff className="h-6 w-6 opacity-60" />
            <span>Photo unavailable</span>
          </div>
        )}

        {onToggleFavourite && (
          <button
            type="button"
            onClick={() => onToggleFavourite(place)}
            aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            className="absolute right-3 top-3 rounded-full bg-[#FFFDF9]/90 p-2 text-[#4A2E20] shadow-sm backdrop-blur transition hover:scale-105 dark:bg-[#231914]/90 dark:text-[#F7EFE7]"
          >
            <Heart
              className={`h-4 w-4 ${isFavourite ? 'fill-[#A63D36] text-[#A63D36]' : ''}`}
            />
          </button>
        )}

        {place.openingHours?.openNow !== undefined && (
          <span
            className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-medium ${
              place.openingHours.openNow
                ? 'bg-[#2C1A12] text-[#FBF5EE]'
                : 'bg-[#73584A]/90 text-[#FBF5EE]'
            }`}
          >
            {place.openingHours.openNow ? 'Open now' : 'Closed'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-bold text-[#2C1A12] dark:text-[#F7EFE7]">
              {place.name}
            </h3>
            {place.rating !== undefined && (
              <span className="flex shrink-0 items-center gap-1 rounded-md bg-[#F3E9DD] px-2 py-0.5 text-xs font-semibold text-[#2C1A12] dark:bg-[#2E211B] dark:text-[#F7EFE7]">
                <Star className="h-3.5 w-3.5 fill-[#A65D37] text-[#A65D37]" />
                {place.rating.toFixed(1)}
                {place.userRatingCount !== undefined && (
                  <span className="font-normal text-[#73584A] dark:text-[#C4B0A0]">
                    ({place.userRatingCount})
                  </span>
                )}
              </span>
            )}
          </div>

          <p className="line-clamp-2 flex items-start gap-1.5 text-xs text-[#73584A] dark:text-[#C4B0A0]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A65D37]" />
            <span>{place.formattedAddress || 'Address unavailable'}</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {place.distanceKm !== undefined && (
              <span className="rounded-full bg-[#F3E9DD] px-2.5 py-0.5 text-xs text-[#4A2E20] dark:bg-[#2E211B] dark:text-[#DFCBB8]">
                {formatDistance(place.distanceKm)}
              </span>
            )}

            {quietMeta && place.quietness && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-[#FBF5EE]"
                style={{ backgroundColor: quietMeta.badgeColor }}
                title="Based on community reports"
              >
                <Volume2 className="h-3 w-3" />
                {quietMeta.label} ({place.quietness.reportCount})
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-[#E4D5C5] pt-3 dark:border-[#3D2D24]">
          <Link
            href={`/places/${encodeURIComponent(place.googlePlaceId)}`}
            className="block w-full rounded-xl bg-[#A65D37] px-3 py-2 text-center text-sm font-semibold text-[#FBF5EE] transition hover:bg-[#8E4D2B]"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
