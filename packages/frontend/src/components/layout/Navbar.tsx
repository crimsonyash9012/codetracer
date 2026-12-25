import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Users, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFriends } from '../../components/friends/FriendsContext';
import { NotificationsDropdown } from '../../components/notifications/NotificationsDropdown';
import { API_BASE_URL } from '../../lib/api-client';
import { Logo } from './Logo';

const MEMBER_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/problems', label: 'Problems' },
  { to: '/contests', label: 'Contests' },
  { to: '/messages', label: 'Messages' },
  { to: '/profile', label: 'Profile' },
];
const GUEST_LINKS = [
  { to: '/problems', label: 'Problems' },
  { to: '/contests', label: 'Contests' },
];

type Tone = 'clear' | 'brand' | 'paper';

const TONE_CLASSES: Record<Tone, string> = {
  clear: 'border-white/35 text-primary-foreground',
  brand: 'border-white/35 bg-brand text-primary-foreground',
  paper: 'border-border bg-background text-foreground',
};

/** On the landing page the bar takes the colour of whatever it is floating over. */
function useLandingTone(isLanding: boolean): Tone {
  const [tone, setTone] = useState<Tone>('clear');

  useEffect(() => {
    if (!isLanding) return;
    const update = () => {
      const heroBottom = document.getElementById('hero')?.getBoundingClientRect().bottom ?? 0;
      setTone(heroBottom <= 100 ? 'paper' : window.scrollY > 8 ? 'brand' : 'clear');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [isLanding]);

  return isLanding ? tone : 'paper';
}

function UnreadBadge({ count, className = '' }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <span
      data-no-glitch
      className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 font-sans text-[10px] font-bold tracking-normal text-background ${className}`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

export function Navbar() {
  const { user, signIn, signOut } = useAuth();
  const { toggleSidebar, unreadChatCount } = useFriends();
  const { pathname } = useLocation();
  const isLanding = pathname === '/';
  const [menuOpen, setMenuOpen] = useState(false);

  const landingTone = useLandingTone(isLanding);
  const tone = menuOpen ? 'paper' : landingTone;
  const onPaper = tone === 'paper';
  const links = user ? MEMBER_LINKS : GUEST_LINKS;

  useEffect(() => setMenuOpen(false), [pathname]);

  const linkClass = (to: string) => {
    const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
    if (onPaper) return active ? 'text-primary' : 'text-muted-foreground hover:text-primary';
    return active ? 'opacity-100' : 'opacity-90 hover:opacity-100';
  };
  const pillClass = `label-dot whitespace-nowrap rounded-full border border-current px-4 py-1.5 transition-colors ${
    onPaper ? 'text-primary hover:bg-primary hover:text-primary-foreground' : 'hover:bg-primary-foreground hover:text-brand'
  }`;
  const iconButton = `relative flex h-9 w-9 items-center justify-center transition-colors ${
    onPaper ? 'text-muted-foreground hover:text-primary' : ''
  }`;

  return (
    <header
      className={`site-header z-40 border-b transition-colors duration-200 ${isLanding ? 'fixed inset-x-0 top-0' : 'relative'} ${TONE_CLASSES[tone]}`}
    >
      <nav aria-label="Main" className="flex h-14 items-center justify-between gap-2 px-4 md:px-8">
        <Link to="/" aria-label="codetracer home" data-no-glitch className={onPaper ? 'text-brand' : ''}>
          <Logo className="text-[1.3rem] sm:text-[1.6rem]" />
        </Link>

        <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
          <div className="hidden items-center gap-6 pr-2 xl:flex xl:gap-8">
            {links.map(({ to, label }) => (
              <Link key={to} to={to} viewTransition className={`label-dot relative transition-colors ${linkClass(to)}`}>
                {label}
                {to === '/messages' && <UnreadBadge count={unreadChatCount} className="absolute -right-4 -top-2.5" />}
              </Link>
            ))}
          </div>

          {user ? (
            <>
              <button onClick={toggleSidebar} className={iconButton} aria-label="Friends and messages">
                <Users className="h-5 w-5" />
                <UnreadBadge count={unreadChatCount} className="absolute -right-1 -top-1" />
              </button>
              <NotificationsDropdown />
              {user.username && (
                <Link to="/profile" aria-label={`${user.username}'s profile`} className="hidden sm:block">
                  <img
                    src={`${API_BASE_URL}/api/users/avatar?username=${user.username}`}
                    alt=""
                    className="h-7 w-7 rounded-full"
                  />
                </Link>
              )}
              <button onClick={() => signOut()} className={`${pillClass} hidden xl:block`}>
                Sign out
              </button>
            </>
          ) : (
            <button onClick={signIn} className={pillClass}>
              Sign in
            </button>
          )}

          <button
            onClick={() => setMenuOpen((open) => !open)}
            className={`${iconButton} xl:hidden`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-y border-border bg-background text-foreground xl:hidden"
        >
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              viewTransition
              onClick={() => setMenuOpen(false)}
              className={`label-dot flex items-center justify-between border-b border-border px-4 py-4 last:border-0 md:px-8 ${linkClass(to)}`}
            >
              {label}
              {to === '/messages' && <UnreadBadge count={unreadChatCount} />}
            </Link>
          ))}
          {user && (
            <button
              onClick={() => signOut()}
              className="label-dot w-full border-t border-border px-4 py-4 text-left text-muted-foreground md:px-8"
            >
              Sign out
            </button>
          )}
        </div>
      )}

      {isLanding && !menuOpen && (
        <div className="flex h-10 items-center justify-center gap-6 border-t border-inherit px-4">
          <span className="label-dot hidden md:inline">The Dhurandhar Chronicles are open</span>
          <Link to="/dhurandhar" className={`label-dot whitespace-nowrap ${onPaper ? 'text-primary' : ''}`}>
            <span className="md:hidden">Dhurandhar Chronicles</span>
            <span className="hidden md:inline">Solve now</span> &gt;
          </Link>
        </div>
      )}
    </header>
  );
}
