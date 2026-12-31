import type { Metadata } from 'next';
import { AppProvider } from '@/context/AppContext';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'QuiteHours — Discover Places. Find Your Peace. Enjoy Your Time.',
  description:
    'Discover real-world cafes, libraries, parks, and study spaces matched to your quietness preference and activity.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#E4D5C5] bg-[#2C1A12] py-5 text-center text-xs text-[#DFCBB8] dark:border-[#3D2D24] dark:bg-[#140D0A]">
            <div className="mx-auto max-w-[1440px] px-4 space-y-1">
              <p className="font-semibold text-[#FBF5EE]">
                QuiteHours — Discover Places. Find Your Peace. Enjoy Your Time.
              </p>
              <p className="opacity-80">
                Live place data &amp; photos powered by Google Maps Platform when enabled.
                Quietness levels reflect community feedback, not real-time decibel measurements.
              </p>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
