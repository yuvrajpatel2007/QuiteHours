import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import type { Session, User } from '@supabase/supabase-js';
import { QUITEHOURS_COLORS } from '@quitehours/shared';
import { getMobileSupabase } from '@/lib/supabase';

export interface MobileLocationState {
  lat?: number;
  lng?: number;
  city?: string;
  label: string;
  source: 'unset' | 'gps' | 'manual';
}

interface MobileContextValue {
  user: User | null;
  session: Session | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  palette: typeof QUITEHOURS_COLORS.light | typeof QUITEHOURS_COLORS.dark;
  location: MobileLocationState;
  locationError: string | null;
  requestAndroidLocation: () => Promise<void>;
  setManualCity: (city: string) => void;
  registerPushNotifications: () => Promise<string | null>;
}

const MobileContext = createContext<MobileContextValue | undefined>(undefined);

export function MobileProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [location, setLocation] = useState<MobileLocationState>({
    label: 'Choose location',
    source: 'unset',
  });
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getMobileSupabase();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const requestAndroidLocation = useCallback(async () => {
    setLocationError(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLocationError(
        'Location permission denied. Enter a city manually to search places.'
      );
      return;
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    setLocation({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      label: 'Current location',
      source: 'gps',
    });
  }, []);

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

  const registerPushNotifications = useCallback(async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return null;
    const token = await Notifications.getExpoPushTokenAsync().catch(() => null);
    return token?.data ?? null;
  }, []);

  const palette =
    theme === 'dark' ? QUITEHOURS_COLORS.dark : QUITEHOURS_COLORS.light;

  return (
    <MobileContext.Provider
      value={{
        user,
        session,
        theme,
        toggleTheme,
        palette,
        location,
        locationError,
        requestAndroidLocation,
        setManualCity,
        registerPushNotifications,
      }}
    >
      {children}
    </MobileContext.Provider>
  );
}

export function useMobile() {
  const ctx = useContext(MobileContext);
  if (!ctx) throw new Error('useMobile must be used within MobileProvider');
  return ctx;
}
