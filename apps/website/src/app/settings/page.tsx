'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Save, Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { getWebsiteSupabase } from '@/lib/supabase';

export default function SettingsPage() {
  const router = useRouter();
  const {
    user,
    theme,
    setThemeMode,
    backgroundEffects,
    setBackgroundEffects,
  } = useApp();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [privacyPublicReports, setPrivacyPublicReports] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setEmail(user.email ?? '');
    apiClient
      .getProfile()
      .then(({ profile, preferences }) => {
        if (profile) {
          setFullName(profile.fullName ?? '');
          setUsername(profile.username ?? '');
          setPhoneNumber(profile.phoneNumber ?? '');
          setAvatarUrl(profile.avatarUrl);
        }
        if (preferences) {
          setPrivacyPublicReports(preferences.privacyPublicReports);
          setNotificationsEnabled(preferences.notificationsEnabled);
          setBackgroundEffects(preferences.backgroundEffects);
        }
      })
      .catch(() => {});
  }, [user, setBackgroundEffects]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const supabase = getWebsiteSupabase();
    if (!file || !user || !supabase) return;

    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (error) {
      setStatusMessage(`Avatar upload failed: ${error.message}`);
      return;
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    setAvatarUrl(data.publicUrl);
    await apiClient.updateProfile({ avatarUrl: data.publicUrl });
    setStatusMessage('Profile photo updated.');
  }

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setStatusMessage(null);

    try {
      await apiClient.updateProfile({
        fullName: fullName || null,
        username: username || null,
        phoneNumber: phoneNumber || null,
      });

      await apiClient.updatePreferences({
        theme,
        backgroundEffects,
        privacyPublicReports,
        notificationsEnabled,
      });

      const supabase = getWebsiteSupabase();
      if (supabase && email && email !== user.email) {
        await supabase.auth.updateUser({ email });
      }

      setStatusMessage('Settings saved successfully.');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const supabase = getWebsiteSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/');
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-forest dark:text-[#F2F4F1]">
        Settings
      </h1>

      <form
        onSubmit={handleSaveAll}
        className="space-y-6 rounded-2xl border border-[#E2DFD7] bg-white p-6 dark:border-[#2D3A33] dark:bg-[#19211D]"
      >
        {/* Account Details */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
            Account Information
          </h2>

          {user ? (
            <>
              <div className="flex items-center gap-4">
                {avatarUrl && (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="h-14 w-14 rounded-full object-cover"
                  />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2DFD7] px-3 py-2 text-xs font-medium hover:bg-cream-muted dark:border-[#2D3A33]">
                  <Upload className="h-4 w-4" />
                  Change Profile Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Phone Number</label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
                  />
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
              Sign in to edit your profile, privacy, and notification settings.
            </p>
          )}
        </div>

        {/* Appearance */}
        <div className="space-y-3 border-t border-[#E2DFD7] pt-5 dark:border-[#2D3A33]">
          <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
            Appearance
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${
                theme === 'light'
                  ? 'border-forest bg-forest text-white'
                  : 'border-[#E2DFD7] dark:border-[#2D3A33]'
              }`}
            >
              Light Theme
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${
                theme === 'dark'
                  ? 'border-[#52B788] bg-[#52B788] text-[#121714]'
                  : 'border-[#E2DFD7] dark:border-[#2D3A33]'
              }`}
            >
              Dark Theme
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={backgroundEffects}
              onChange={(e) => setBackgroundEffects(e.target.checked)}
            />
            Enable subtle background effects
          </label>
        </div>

        {/* Privacy & Notifications */}
        {user && (
          <div className="space-y-2 border-t border-[#E2DFD7] pt-5 dark:border-[#2D3A33]">
            <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
              Privacy &amp; Notifications
            </h2>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={privacyPublicReports}
                onChange={(e) => setPrivacyPublicReports(e.target.checked)}
              />
              Allow my quietness reports to help other QuiteHours users
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
              />
              Enable quiet-place updates &amp; notifications
            </label>
          </div>
        )}

        {statusMessage && (
          <p className="text-xs font-medium text-forest dark:text-[#52B788]">
            {statusMessage}
          </p>
        )}

        {user && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DFD7] pt-5 dark:border-[#2D3A33]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-hover"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-[#B4433A]/40 px-4 py-2.5 text-sm font-medium text-[#B4433A] hover:bg-[#B4433A]/10"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
