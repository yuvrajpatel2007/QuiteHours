'use client';

import { AlertTriangle } from 'lucide-react';
import type { ProviderStatus } from '@quitehours/shared';

export function ProviderBanner({
  status,
}: {
  status: ProviderStatus['places'] | null;
}) {
  if (!status || status.available) return null;

  return (
    <div className="rounded-2xl border border-[#C69C72]/60 bg-[#F3E9DD] p-4 text-[#4A2E20] dark:border-[#6E4D36] dark:bg-[#2E211B] dark:text-[#F3D8B6]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#A65D37] dark:text-[#D49E6A]" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold">
            Live Place Discovery Setup Required ({status.status.replace('_', ' ')})
          </p>
          <p className="leading-relaxed opacity-90">{status.message}</p>
          <p className="text-xs opacity-75">
            QuiteHours never displays invented businesses, fake ratings, or AI-generated
            venue photos when live Google Places access is unavailable.
          </p>
        </div>
      </div>
    </div>
  );
}
