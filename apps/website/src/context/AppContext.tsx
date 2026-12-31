'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Place } from '@quitehours/shared';
import { getWebsiteSupabase } from '@/lib/supabase';

export interface UserLocationState {
  lat?: number;
  lng?: number;
  city?: string;
  label: string;
  source: 'unset' | 'gps' | 'manual';
}

interface AppContextValue {
  user: User | null;
  session: Session | null;
  authLoading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setThemeMode: (mode: 'light' | 'dark') => void;
  backgroundEffects: boolean;
  setBackgroundEffects: (enabled: boolean) => void;
  location: UserLocationState;
  setManualCity: (city: string) => void;
  requestGpsLocation: () => Promise<void>;
  locationError: string | null;
  recentlyViewed: Place[];
  addRecentlyViewed: (place: Place) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);
const RECENT_KEY = 'quitehours_recently_viewed_v1';
const THEME_KEY = 'quitehours_theme_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [backgroundEffects, setBackgroundEffects] = useState(true);
  const [location, setLocation] = useState<UserLocationState>({
    label: 'Choose location',
    source: 'unset',
  });
  const [locationError, setLocationError] = useState<string | null>(null);
  const [recentlyViewed, setRecentlyViewed] = useState<Place[]>([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }

    try {
      const rawRecent = localStorage.getItem(RECENT_KEY);
      if (rawRecent) {
        const parsed = JSON.parse(rawRecent) as Place[];
        if (Array.isArray(parsed)) setRecentlyViewed(parsed);
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  useEffect(() => {
    const supabase = getWebsiteSupabase();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const setThemeMode = useCallback((mode: 'light' | 'dark') => {
    setTheme(mode);
    localStorage.setItem(THEME_KEY, mode);
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setThemeMode]);

  const setManualCity = useCallback((city: string) => {
    const trimmed = city.trim();
    setLocationError(null);
    if (!trimmed) {
      setLocation({ label: 'Choose location', source: 'unset' });
      return;
    }
    setLocation({
      city: trimmed,
      label: trimmed,
      source: 'manual',
    });
  }, []);

  const requestGpsLocation = useCallback(async () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please enter a city manually.');
      return;
    }

    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: 'Current location',
            source: 'gps',
          });
          resolve();
        },
        () => {
          setLocationError(
            'Location permission was denied. You can still search by entering a city manually.'
          );
          resolve();
        },
        { enableHighAccuracy: false, timeout: 10000 }
      );
    });
  }, []);

  const addRecentlyViewed = useCallback((place: Place) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.googlePlaceId !== place.googlePlaceId);
      const next = [place, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        session,
        authLoading,
        theme,
        toggleTheme,
        setThemeMode,
        backgroundEffects,
        setBackgroundEffects,
        location,
        setManualCity,
        requestGpsLocation,
        locationError,
        recentlyViewed,
        addRecentlyViewed,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
