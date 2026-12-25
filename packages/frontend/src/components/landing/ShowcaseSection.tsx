import type { ReactNode } from 'react';
import { useGlitchOnView } from '../../hooks/useGlitchOnView';
import { PixelGlitch } from '../effects/PixelGlitch';

interface ShowcaseSectionProps {
  eyebrow: string;
  title: string;
  points: string[];
  /** The product demo shown beside the copy. */
  children: ReactNode;
  /** Put the demo on the left on wide screens. */
  flip?: boolean;
}

export function ShowcaseSection({ eyebrow, title, points, children, flip = false }: ShowcaseSectionProps) {
  const eyebrowRef = useGlitchOnView<HTMLParagraphElement>();

  return (
    <section className="relative border-t border-border px-4 py-20 md:px-8 md:py-32">
      <PixelGlitch density={1.1} />
      <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div data-pixel-avoid className={flip ? 'lg:order-2' : ''}>
          <p ref={eyebrowRef} className="label-dot text-primary">
            {eyebrow}
          </p>
          <h2 className="display mt-6 max-w-[14em] text-[clamp(2.3rem,4.4vw,4.2rem)]">{title}</h2>
          <ul className="mt-8 max-w-[34rem] border-t border-border font-type text-muted-foreground">
            {points.map((point) => (
              <li key={point} className="border-b border-border py-3 leading-snug">
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div data-pixel-avoid className="min-w-0">
          {children}
        </div>
      </div>
    </section>
  );
}
