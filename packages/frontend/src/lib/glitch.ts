const SYMBOLS = '<>/{}[]*&#=+;:01';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789<>/#*';
const LOWER = 'abcdefghjkmnopqrstuvwxyz0123456789<>/#*';

/** How long a text glitch lasts, whatever the label length. */
const DURATION = 340;
const FRAME = 34;
const MAX_LABEL = 44;

/** Hoverable things that behave like a button or tab. */
const TARGETS = 'a, button, [role="tab"], [role="button"]';
const EXCLUDED = '[data-no-glitch], .monaco-editor, pre, code';

const running = new WeakSet<Element>();

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function pick(chars: string): string {
  return chars[Math.floor(Math.random() * chars.length)];
}

function scrambleChar(char: string, source: string, monospaced: boolean): string {
  if (/\s/.test(char)) return char;
  // In proportional faces, only reuse the label's own letters so its width barely moves.
  if (!monospaced) return pick(source);
  if (/[A-Z0-9]/.test(char)) return pick(UPPER);
  if (/[a-z]/.test(char)) return pick(LOWER);
  return pick(SYMBOLS);
}

/**
 * Scramble an element's text, then reveal it left to right.
 *
 * Works on the existing text nodes, so it can run on React-rendered content: if React
 * changes a node mid-animation, that node is left alone.
 */
export function glitchElement(element: Element): void {
  if (running.has(element) || prefersReducedMotion()) return;

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; original: string; written: string; source: string; monospaced: boolean }[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const original = node.data;
    if (!original.trim() || !node.parentElement) continue;
    nodes.push({
      node,
      original,
      written: original,
      source: original.replace(/\s/g, ''),
      monospaced: /Doto|Mono/.test(getComputedStyle(node.parentElement).fontFamily.split(',')[0]),
    });
  }
  if (nodes.length === 0) return;

  running.add(element);
  const start = performance.now();
  let lastFrame = 0;

  const tick = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - start) / DURATION));
    if (progress < 1 && now - lastFrame < FRAME) {
      requestAnimationFrame(tick);
      return;
    }
    lastFrame = now;

    for (const item of nodes) {
      if (item.node.data !== item.written) continue;
      const revealed = progress * item.original.length;
      item.written = Array.from({ length: item.original.length }, (_, i) =>
        i < revealed ? item.original[i] : scrambleChar(item.original[i], item.source, item.monospaced)
      ).join('');
      item.node.data = item.written;
    }

    if (progress < 1) requestAnimationFrame(tick);
    else running.delete(element);
  };
  requestAnimationFrame(tick);
}

/** Glitch every button, link and tab label on mouse hover. Returns a cleanup function. */
export function installHoverGlitch(): () => void {
  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const target = event.target.closest(TARGETS);
    if (!target || target.closest(EXCLUDED)) return;
    if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    // Skip cards and rows that happen to be links.
    if ((target.textContent ?? '').trim().length > MAX_LABEL) return;
    glitchElement(target);
  };

  document.addEventListener('pointerover', onPointerOver);
  return () => document.removeEventListener('pointerover', onPointerOver);
}
