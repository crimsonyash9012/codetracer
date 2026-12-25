import { useEffect, useRef } from 'react';
import { glitchElement } from '../lib/glitch';

/** Run the text glitch once, when the element first scrolls into view. */
export function useGlitchOnView<T extends Element>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        glitchElement(element);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}
