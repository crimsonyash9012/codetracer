import { useEffect, useRef } from 'react';
import { pick, prefersReducedMotion } from '../../lib/glitch';

const CODE = [
  'int lo=0,hi=n-1;while(lo<=hi){int mid=lo+(hi-lo)/2;if(a[mid]==x)return mid;a[mid]<x?lo=mid+1:hi=mid-1;}',
  'for(auto&[v,w]:adj[u])if(d[u]+w<d[v]){d[v]=d[u]+w;pq.push({d[v],v});}',
  'int find(int x){return p[x]==x?x:p[x]=find(p[x]);}',
  'dp[i][j]=max(dp[i-1][j],dp[i-1][j-w[i]]+v[i]);',
  'while(fast&&fast->next){slow=slow->next;fast=fast->next->next;}',
  'unordered_map<int,int>seen;if(seen.count(t-a[i]))return{seen[t-a[i]],i};',
].join('');
const GLYPHS = 'ABCDEFGHKLMNPRSTUVWXYZ0123456789<>{}[]()/*&%#=+-;:?!';

const CELL_X = 17;
const CELL_Y = 24;
const MUTATE_EVERY = 70;

interface CodeFieldProps {
  /** Any CSS colour; each character's opacity is handled separately. */
  color: string;
  /** Reach of the cursor, in pixels. */
  radius?: number;
  maxOpacity?: number;
}

/**
 * Code hidden in the background of the nearest positioned ancestor. Only characters within
 * reach of the cursor are visible, and moving across them makes them change.
 *
 * Elements marked `data-code-avoid` inside that ancestor keep a clear area behind them.
 */
export function CodeField({ color, radius = 190, maxOpacity = 0.75 }: CodeFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !host || !context) return;

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let blocked = new Uint8Array(0);
    let changedUntil = new Float64Array(0);
    let shown: string[] = [];

    let pointer: { x: number; y: number } | null = null;
    let x = 0;
    let y = 0;
    let strength = 0;
    let lastMutation = 0;
    let frame = 0;

    const codeAt = (index: number) => {
      const row = Math.floor(index / columns);
      return CODE[(row * 47 + (index % columns)) % CODE.length];
    };

    const layout = () => {
      const bounds = host.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      columns = Math.ceil(width / CELL_X);
      rows = Math.ceil(height / CELL_Y);
      blocked = new Uint8Array(columns * rows);
      changedUntil = new Float64Array(columns * rows);
      shown = Array.from({ length: columns * rows }, (_, i) => codeAt(i));

      host.querySelectorAll('[data-code-avoid]').forEach((element) => {
        const box = element.getBoundingClientRect();
        const left = Math.floor((box.left - bounds.left - 10) / CELL_X);
        const right = Math.floor((box.right - bounds.left + 10) / CELL_X);
        const top = Math.floor((box.top - bounds.top - 8) / CELL_Y);
        const bottom = Math.floor((box.bottom - bounds.top + 8) / CELL_Y);
        for (let row = Math.max(0, top); row <= Math.min(rows - 1, bottom); row++) {
          for (let col = Math.max(0, left); col <= Math.min(columns - 1, right); col++) {
            blocked[row * columns + col] = 1;
          }
        }
      });
    };

    const draw = (now: number) => {
      frame = 0;
      const bounds = canvas.getBoundingClientRect();
      const localX = pointer ? pointer.x - bounds.left : x;
      const localY = pointer ? pointer.y - bounds.top : y;
      const inside = pointer !== null && localX >= 0 && localX <= width && localY >= 0 && localY <= height;

      if (inside) {
        if (strength < 0.02) {
          x = localX;
          y = localY;
        }
        x += (localX - x) * 0.28;
        y += (localY - y) * 0.28;
      }
      strength += ((inside ? 1 : 0) - strength) * 0.14;

      context.clearRect(0, 0, width, height);
      if (!inside && strength < 0.02) {
        strength = 0;
        return;
      }

      const moving = inside && Math.hypot(localX - x, localY - y) > 1.5;
      const mutate = !reduced && now - lastMutation > MUTATE_EVERY;
      if (mutate) lastMutation = now;
      let settling = false;

      context.font = "900 17px Doto, 'Libertinus Mono', monospace";
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = color;

      const firstRow = Math.max(0, Math.floor((y - radius) / CELL_Y));
      const lastRow = Math.min(rows - 1, Math.ceil((y + radius) / CELL_Y));
      const firstCol = Math.max(0, Math.floor((x - radius) / CELL_X));
      const lastCol = Math.min(columns - 1, Math.ceil((x + radius) / CELL_X));

      for (let row = firstRow; row <= lastRow; row++) {
        for (let col = firstCol; col <= lastCol; col++) {
          const index = row * columns + col;
          if (blocked[index]) continue;
          const cx = (col + 0.5) * CELL_X;
          const cy = (row + 0.5) * CELL_Y;
          const distance = Math.hypot(cx - x, cy - y);
          if (distance > radius) continue;

          if (mutate) {
            if (moving && Math.random() < 0.3) changedUntil[index] = now + 200 + Math.random() * 500;
            shown[index] = changedUntil[index] > now ? pick(GLYPHS) : codeAt(index);
          }
          if (changedUntil[index] > 0) {
            settling = true;
            if (shown[index] === codeAt(index) && changedUntil[index] <= now) changedUntil[index] = 0;
          }

          const falloff = Math.min(1, (1 - distance / radius) * 1.7);
          context.globalAlpha = falloff * strength * maxOpacity;
          context.fillText(shown[index], cx, cy);
        }
      }
      context.globalAlpha = 1;

      // Sleep once the pointer rests and every character has settled.
      if (moving || settling || !inside || strength < 0.99) request();
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      request();
    };
    const onLeave = () => {
      pointer = null;
      request();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') onLeave();
    };
    const onScroll = () => {
      if (pointer) request();
    };

    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(host);
    host.querySelectorAll('[data-code-avoid]').forEach((element) => observer.observe(element));
    void document.fonts.load('900 17px Doto').then(layout, () => undefined);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onLeave);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [color, radius, maxOpacity]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
