import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/glitch';
import { PixelGlitch } from '../effects/PixelGlitch';

const PARAGRAPHS = [
  ['Every pointer moved.', 'Every node visited.', 'Every edge relaxed.'],
  ['That’s an algorithm.'],
  ['Reading it gives you the answer.'],
  ['Tracing it gives you the intuition.'],
  ['So stop memorising solutions.'],
  ['Start watching them run.'],
];

/** Words still fading at once, so the reveal reads as a sweep rather than a switch. */
const SWEEP = 5;
const UNREAD = 0.2;

export function Manifesto() {
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const text = textRef.current;
    if (!text || prefersReducedMotion()) return;
    const words = Array.from(text.querySelectorAll<HTMLElement>('[data-word]'));

    const update = () => {
      const box = text.getBoundingClientRect();
      const progress = (window.innerHeight * 0.68 - box.top) / box.height;
      const head = progress * (words.length + SWEEP);
      words.forEach((word, i) => {
        const read = Math.min(1, Math.max(0, (head - i) / SWEEP));
        word.style.opacity = String(UNREAD + (1 - UNREAD) * read);
      });
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <section aria-label="Why codetracer" className="relative px-4 py-32 md:px-8 md:py-52">
      <PixelGlitch />
      <div
        ref={textRef}
        data-pixel-avoid
        className="display relative mx-auto w-fit max-w-[46rem] space-y-[0.75em] text-[clamp(2rem,4.4vw,3.9rem)] !leading-[1.08]"
      >
        {PARAGRAPHS.map((lines) => (
          <p key={lines[0]}>
            {lines.map((line) => (
              <span key={line} className="block">
                {line.split(' ').map((word, i) => (
                  <span key={i} data-word>
                    {word}{' '}
                  </span>
                ))}
              </span>
            ))}
          </p>
        ))}
      </div>
    </section>
  );
}
