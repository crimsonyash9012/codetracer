import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Providers } from '../components/layout/Providers';
import { Navbar } from '../components/layout/Navbar';
import { FriendsSidebar } from '../components/friends/FriendsSidebar';
import { installHoverGlitch } from '../lib/glitch';

/** Text animations stay out of the app itself. */
const GLITCH_ROUTES = ['/', '/auth/signin', '/onboarding'];

/**
 * Root layout component that wraps all pages.
 *
 * - Provides global context (Providers)
 * - Renders Navbar and FriendsSidebar on all pages
 * - Runs the hover text glitch, on the landing and sign-in/sign-up pages only
 * - Uses Outlet for nested routes
 */
export function RootLayout() {
  const { pathname } = useLocation();
  const animateText = GLITCH_ROUTES.includes(pathname);

  useEffect(() => {
    if (animateText) return installHoverGlitch();
  }, [animateText]);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground antialiased">
      <Providers>
        <Navbar />
        <FriendsSidebar />
        <Outlet />
      </Providers>
      <ScrollRestoration />
    </div>
  );
}
