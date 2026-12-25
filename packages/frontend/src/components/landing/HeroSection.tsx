import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Chevrons } from '../effects/Chevrons';
import { CodeField } from '../effects/CodeField';

export function HeroSection() {
  const { user } = useAuth();

  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-brand px-4 pb-6 pt-28 text-primary-foreground md:px-8"
    >
      <Chevrons />
      {/* The navbar floats over this strip from outside the section */}
      <div data-code-avoid aria-hidden="true" className="absolute inset-x-0 top-0 h-24" />
      <CodeField color="#fff6ee" maxOpacity={1} />

      <div className="relative my-auto py-4">
        <h1 className="display text-[clamp(3rem,min(8.6vw,14svh),10rem)]">
          <span data-code-avoid className="block w-fit">Master DSA,</span>
          <span data-code-avoid className="block w-fit">one problem</span>
          <span data-code-avoid className="block w-fit">at a time</span>
        </h1>

        {/* Kept narrow so the copy stays on flat orange, clear of the chevrons */}
        <p
          data-code-avoid
          className="mt-6 max-w-[34rem] text-pretty font-type text-[1.02rem] leading-relaxed md:max-w-[26rem] lg:max-w-[30rem] xl:max-w-[38rem]"
        >
          {user && (
            <>
              Welcome back,{' '}
              <Link to="/profile" className="underline underline-offset-4">
                {user.username ?? user.name}
              </Link>
              .{' '}
            </>
          )}
          codetracer is the practice arena where you write C++, watch your algorithm run step by step, and get nudged by
          an AI coach that never gives the answer away.
        </p>

        <div data-code-avoid className="mt-7 flex w-full flex-col gap-3 sm:w-fit sm:flex-row">
          <Link to="/problems" className="btn-pill bg-primary-foreground text-primary hover:bg-foreground hover:text-primary-foreground">
            {user ? 'Continue solving' : 'Start solving'}
          </Link>
          <Link to="/contests" className="btn-pill hover:bg-primary-foreground hover:text-primary">
            View contests
          </Link>
        </div>
      </div>
    </section>
  );
}
