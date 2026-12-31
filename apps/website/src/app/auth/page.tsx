'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Leaf } from 'lucide-react';
import {
  getWebsiteSupabase,
  isWebsiteSupabaseConfigured,
} from '@/lib/supabase';

type AuthMode = 'login' | 'signup' | 'forgot';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isWebsiteSupabaseConfigured();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = getWebsiteSupabase();
    if (!supabase) {
      setError(
        'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env file.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push('/profile');
      } else if (mode === 'signup') {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });
        if (signUpErr) throw signUpErr;
        setMessage(
          'Account created! Please check your email inbox to verify your email address.'
        );
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          email,
          { redirectTo: `${window.location.origin}/auth` }
        );
        if (resetErr) throw resetErr;
        setMessage('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-[#E2DFD7] bg-white p-8 shadow-sm dark:border-[#2D3A33] dark:bg-[#19211D]">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white">
            <Leaf className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-xl font-bold text-forest dark:text-[#F2F4F1]">
            {mode === 'login'
              ? 'Welcome back to QuiteHours'
              : mode === 'signup'
              ? 'Create your QuiteHours account'
              : 'Reset your password'}
          </h1>
        </div>

        {!configured && (
          <div className="mb-4 rounded-xl border border-[#B07D4F]/40 bg-[#FAF3E8] p-3 text-xs text-[#5C3D1E]">
            Supabase environment variables are not set yet. Authentication will work
            once you add your Supabase keys to <code>.env</code>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="text-xs font-medium">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2.5 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2.5 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="text-xs font-medium">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2DFD7] bg-cream px-3 py-2.5 text-sm dark:border-[#2D3A33] dark:bg-[#121714]"
              />
            </div>
          )}

          {error && <p className="text-xs text-[#B4433A]">{error}</p>}
          {message && (
            <p className="text-xs text-forest dark:text-[#52B788]">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest py-3 text-sm font-semibold text-white hover:bg-forest-hover disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Sign Up'
              : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-6 flex flex-col gap-2 text-center text-xs text-[#5A6660] dark:text-[#A8B5AE]">
          {mode !== 'login' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="hover:underline"
            >
              Already have an account? Sign in
            </button>
          )}
          {mode !== 'signup' && (
            <button
              type="button"
              onClick={() => setMode('signup')}
              className="hover:underline"
            >
              New to QuiteHours? Create an account
            </button>
          )}
          {mode !== 'forgot' && (
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="hover:underline"
            >
              Forgot your password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
