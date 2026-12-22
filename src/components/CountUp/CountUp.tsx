import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export interface CountUpProps {
  /** The figure as it should finally read: "75+", "1,200", "$4.5M". Text with no number in it is shown as is. */
  value: string;
  /** How long the count takes, in ms. Default 1600. */
  durationMs?: number;
  /** Wait this long after the figure comes into view, in ms (to stagger a row of figures). Default 0. */
  delayMs?: number;
  className?: string;
}

interface Figure {
  prefix: string;
  target: number;
  decimals: number;
  grouped: boolean;
  suffix: string;
}

/** Splits "75+" into "", 75, "+". Null when there is nothing to count (no digits, or zero). */
export function parseFigure(value: string): Figure | null {
  const m = /^([^\d]*?)(\d[\d,]*(?:\.\d+)?)([^]*)$/.exec(value);
  if (!m) return null;
  const digits = m[2].replace(/,/g, '');
  const target = Number(digits);
  if (!Number.isFinite(target) || target === 0) return null;
  return { prefix: m[1], target, decimals: (digits.split('.')[1] ?? '').length, grouped: m[2].includes(','), suffix: m[3] };
}

function format(f: Figure, n: number): string {
  const fixed = n.toFixed(f.decimals);
  const [int, dec] = fixed.split('.');
  const body = f.grouped ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : int;
  return `${f.prefix}${body}${dec ? `.${dec}` : ''}${f.suffix}`;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// A figure that counts up from zero the first time it scrolls into view, then stays put. The page's own HTML (and
// a search engine, and a visitor without JavaScript) has the final figure: the count only takes over in the
// browser, once it knows the figure is still off screen or just arriving. Screen readers only ever get the final
// figure, the width is held at the final figure's so the text around it does not shift while the digits change,
// and with reduced motion, or text with no number in it ("[000]+"), the figure simply shows.
export function CountUp({ value, durationMs = 1600, delayMs = 0, className = '' }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();
  const figure = parseFigure(value);
  // null: show the final figure as plain text (server render, reduced motion, nothing to count, or done).
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !figure || typeof IntersectionObserver === 'undefined') { setShown(null); return; }
    setShown(format(figure, 0));
    let frame = 0;
    let timer = 0;
    let answered = false;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        if (t >= 1) { setShown(null); return; }
        setShown(format(figure, figure.target * easeOut(t)));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(entries => {
      answered = true;
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        timer = window.setTimeout(run, delayMs);
      }
    }, { threshold: 0.6 });
    io.observe(el);
    // An observer always answers once on its own; if this one never does, show the figure rather than a zero.
    const bail = window.setTimeout(() => { if (!answered) { io.disconnect(); setShown(null); } }, 1500);
    return () => { io.disconnect(); cancelAnimationFrame(frame); window.clearTimeout(timer); window.clearTimeout(bail); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced, durationMs, delayMs]);

  if (shown === null) return <span ref={ref} className={className}>{value}</span>;
  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      <span aria-hidden="true" className="invisible">{value}</span>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 whitespace-nowrap">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
