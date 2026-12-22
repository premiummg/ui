import { useMemo, useState, type ReactNode } from 'react';
import { useUiText } from '../../lib/i18n';

export interface AutoScrollStripProps<T> {
  items: readonly T[];
  /** Draws one card. `hidden` is true for the copies that make the loop: give any link in them `tabIndex={-1}`. */
  renderItem: (item: T, hidden: boolean) => ReactNode;
  /** Classes for each card's slot, such as a fixed width (`w-80`). Default `shrink-0`. */
  itemClassName?: string;
  /** Override the built-in "Pause" / "Play" text. */
  labels?: { pause?: string; play?: string };
  /** Seconds per item in the list for one full run, so a long list does not race past. Default 5. */
  secondsPerItem?: number;
  /** A short list is repeated until one run holds at least this many cards, so it always fills the row. Default 10. */
  minItems?: number;
  className?: string;
}

const TEXT = {
  en: { pause: 'Pause', play: 'Play' },
  fr: { pause: 'Pause', play: 'Lecture' },
};

// A row of cards that scrolls on its own, endlessly: the engine under LogoCarousel and QuoteCarousel. The list is
// laid out twice and the track slid by half its width, so the loop has no seam; a short list is repeated first so
// one run always fills the row. The row holds still while the pointer is on it or the keyboard focus is inside it,
// has a Pause button of its own (motion that lasts over 5 seconds must be stoppable, WCAG 2.2.2), and stands still
// as a centred wrap for people who asked the system for less motion (.auto-strip-* in styles.css). The button sits
// outside the moving part on purpose: pressing Play restarts the row at once, even with the pointer still on it.
// Only the first run is real: the copies that make the loop are hidden from screen readers and the keyboard, but a
// pointer can still click them (not `inert`, which would leave most of the cards on screen dead to the mouse).
export function AutoScrollStrip<T>({
  items,
  renderItem,
  itemClassName = 'shrink-0',
  labels,
  secondsPerItem = 5,
  minItems = 10,
  className = '',
}: AutoScrollStripProps<T>) {
  const base = useUiText(TEXT);
  const t = { pause: labels?.pause ?? base.pause, play: labels?.play ?? base.play };
  const [paused, setPaused] = useState(false);
  const run = useMemo(() => {
    const copies = items.length ? Math.max(1, Math.ceil(minItems / items.length)) : 0;
    return Array.from({ length: copies }, () => items).flat();
  }, [items, minItems]);
  if (!items.length) return null;

  const slot = (item: T, key: string, hidden: boolean) => (
    <li key={key} className={itemClassName} {...(hidden ? { 'aria-hidden': true } : {})}>
      {renderItem(item, hidden)}
    </li>
  );

  return (
    <div className={`auto-strip ${className}`} data-paused={paused || undefined}>
      <div className="auto-strip-viewport overflow-hidden">
        <div className="auto-strip-track flex w-max" style={{ animationDuration: `${items.length * secondsPerItem}s` }}>
          <ul className="flex gap-4 pr-4">{run.map((item, i) => slot(item, `a${i}`, i >= items.length))}</ul>
          <ul className="auto-strip-copy flex gap-4 pr-4" aria-hidden="true">
            {run.map((item, i) => slot(item, `b${i}`, true))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(p => !p)}
        aria-pressed={paused}
        className="auto-strip-toggle mt-4 ml-auto flex items-center gap-2 rounded px-2 py-1 font-heading font-bold text-sm text-gray-600 dark:text-gray-300 hover:text-(--premium-red) dark:hover:text-white"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {paused ? <path d="M7 4.5v15l12-7.5z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
        </svg>
        {paused ? t.play : t.pause}
      </button>
    </div>
  );
}
