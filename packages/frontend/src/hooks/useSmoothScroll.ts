import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { prefersReducedMotion } from '../lib/glitch';

/** Eased wheel scrolling while the calling page is mounted. Touch keeps native momentum. */
export function useSmoothScroll(): void {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.1, autoRaf: true, allowNestedScroll: true });
    return () => lenis.destroy();
  }, []);
}
