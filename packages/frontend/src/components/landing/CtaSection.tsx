import { Link } from 'react-router-dom';
import { getProblems } from '../../data/problems';
import { useAuth } from '../../contexts/AuthContext';
import { CodeField } from '../effects/CodeField';
import { Logo } from '../layout/Logo';

const FOOTER_LINKS = [
  { to: '/problems', label: 'Problems' },
  { to: '/contests', label: 'Contests' },
  { to: '/dhurandhar', label: 'Dhurandhar' },
];

export function CtaSection() {
  const { user } = useAuth();
  const problems = getProblems();
  const categoryCount = new Set(problems.map((p) => p.category)).size;

  return (
    <footer className="relative overflow-hidden border-t border-border px-4 pb-8 pt-16 md:px-8 md:pt-24">
      <CodeField color="hsl(15 99% 48%)" maxOpacity={1} />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div data-code-avoid>
            <Logo className="text-[2rem] text-brand md:text-[2.4rem]" />
          </div>
          <p data-code-avoid className="font-type text-muted-foreground">
            {problems.length} problems across {categoryCount} categories, free and open
          </p>
        </div>

        <h2 className="display my-16 text-[clamp(2.4rem,11vw,14rem)] uppercase md:my-24">
          <span className="flex justify-between">
            <span data-code-avoid>Code.</span> <span data-code-avoid>Submit.</span>
          </span>
          <span className="flex justify-between">
            <span data-code-avoid>Level</span> <span data-code-avoid>up.</span>
          </span>
        </h2>

        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Footer" data-code-avoid className="flex flex-wrap gap-x-9 gap-y-4">
            {FOOTER_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} className="label-dot text-muted-foreground transition-colors hover:text-primary">
                {label}
              </Link>
            ))}
          </nav>
          <div data-code-avoid className="flex flex-col gap-3 sm:flex-row">
            {!user && (
              <Link to="/auth/signin" className="btn-pill text-primary hover:bg-primary hover:text-primary-foreground">
                Create account
              </Link>
            )}
            <Link
              to="/problems"
              className="btn-pill !border-primary bg-primary text-primary-foreground hover:!border-foreground hover:bg-foreground"
            >
              {user ? 'Continue solving' : 'Start solving'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
