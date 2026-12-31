'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Coffee, Moon, Sun, User, Settings, Search, Home } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function Navbar() {
  const pathname = usePathname();
  const { user, theme, toggleTheme } = useApp();

  const navLinks = [
    { href: '/', label: 'Discover', icon: Home },
    { href: '/search', label: 'Explore', icon: Search },
    { href: '/profile', label: 'Saved & Profile', icon: User },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#4A2E20] bg-[#2C1A12] text-[#FBF5EE] shadow-sm dark:border-[#3D2D24] dark:bg-[#140D0A]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A65D37] text-[#FBF5EE] shadow-sm">
            <Coffee className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-lg font-bold tracking-tight text-[#FBF5EE]">
              QuiteHours
            </span>
            <span className="hidden text-[11px] text-[#DFCBB8] sm:block">
              Find your peace, sip by sip
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'text-[#FBF5EE]'
                    : 'text-[#DFCBB8] hover:text-[#FBF5EE]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#A65D37]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="rounded-lg border border-[#5C3A28] bg-[#3B2419] p-2 text-[#FBF5EE] transition hover:bg-[#4A2E20]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#E6B88A]" />
            ) : (
              <Moon className="h-4 w-4 text-[#DFCBB8]" />
            )}
          </button>

          {user ? (
            <Link
              href="/profile"
              className="rounded-xl bg-[#A65D37] px-4 py-2 text-sm font-semibold text-[#FBF5EE] transition hover:bg-[#8E4D2B]"
            >
              My Account
            </Link>
          ) : (
            <Link
              href="/auth"
              className="rounded-xl bg-[#A65D37] px-4 py-2 text-sm font-semibold text-[#FBF5EE] transition hover:bg-[#8E4D2B]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
