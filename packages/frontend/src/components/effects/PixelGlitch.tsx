import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/glitch';

/** Scroll distance after which a cluster takes a new shape. */
const STEP = 150;
const GLITCH_MS = 170;

interface Cluster {
  col: number;
  row: number;
  seed: number;
  epoch: number;
  glitchUntil: number;
}

/** Deterministic 0..1 noise, so a given scroll position always looks the same. */
function noise(a: number, b: number): number {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

interface PixelGlitchProps {
  /** Average number of clusters per 100,000 square pixels. */
  density?: number;
}

/**
 * Small orange pixel clusters that jump into new shapes as the page scrolls.
 * Fills the nearest positioned ancestor, staying clear of `data-pixel-avoid` elements.
 */
export function PixelGlitch({ density = 1.6 }: PixelGlitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !host || !context) return;

    const reduced = prefersReducedMotion();
    let cell = 13;
    let clusters: Cluster[] = [];
    let avoid: { left: number; right: number; top: number; bottom: number }[] = [];
    let visible = false;
    let frame = 0;

    const draw = (now: number) => {
      frame = 0;
      let animating = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = `hsl(${getComputedStyle(canvas).getPropertyValue('--brand')})`;

      for (const cluster of clusters) {
        const epoch = reduced ? 0 : Math.floor((window.scrollY + cluster.seed * STEP) / STEP);
        if (epoch !== cluster.epoch) {
          cluster.epoch = epoch;
          cluster.glitchUntil = now + GLITCH_MS;
        }
        const glitching = !reduced && now < cluster.glitchUntil;
        if (glitching) animating = true;

        // Mid-glitch, flick through throwaway shapes with torn, offset rows.
        const shape = glitching ? epoch * 31 + Math.floor(now / 45) : epoch * 31;
        const key = cluster.seed * 997;
        if (!glitching && noise(key, shape) < 0.25) continue;

        for (let row = 0; row < 3; row++) {
          const tear = glitching ? Math.round((noise(key + row, shape + 5) - 0.5) * 5) : 0;
          for (let col = 0; col < 4; col++) {
            if (noise(key + row * 7 + col * 13, shape + 1) > 0.36) continue;
            const x = (cluster.col + col + tear) * cell;
            const y = (cluster.row + row) * cell;
            const covered = avoid.some(
              (box) => x + cell > box.left && x < box.right && y + cell > box.top && y < box.bottom
            );
            if (!covered) context.fillRect(x, y, cell, cell);
          }
        }
      }
      if (animating && visible) request();
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const layout = () => {
      const bounds = host.getBoundingClientRect();
      // Squares sit on whole pixels, so a 1x canvas stays sharp and cheap.
      canvas.width = Math.round(bounds.width);
      canvas.height = Math.round(bounds.height);
      cell = bounds.width < 768 ? 9 : 13;

      avoid = Array.from(host.querySelectorAll('[data-pixel-avoid]'), (element) => {
        const box = element.getBoundingClientRect();
        return {
          left: box.left - bounds.left - 14,
          right: box.right - bounds.left + 14,
          top: box.top - bounds.top - 14,
          bottom: box.bottom - bounds.top + 14,
        };
      });

      const count = Math.max(4, Math.round((bounds.width * bounds.height * density) / 100_000));
      clusters = Array.from({ length: count }, (_, i) => ({
        col: Math.floor((noise(i, 1) * bounds.width) / cell),
        row: Math.floor((((i + noise(i, 2)) / count) * bounds.height) / cell),
        seed: noise(i, 3),
        epoch: 0,
        glitchUntil: 0,
      }));
      request();
    };

    const onScroll = () => {
      if (visible) request();
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onScroll();
    });
    const resize = new ResizeObserver(layout);

    intersection.observe(host);
    resize.observe(host);
    host.querySelectorAll('[data-pixel-avoid]').forEach((element) => resize.observe(element));
    if (!reduced) window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [density]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
