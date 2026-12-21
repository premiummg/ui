import { useMemo, useState } from 'react';
import { useUiText } from '../../lib/i18n';

export interface LogoCarouselItem {
  /** The partner's name: the logo's alt text, and what the card shows while there is no logo. */
  name: string;
  /** The logo. Without it the card shows the name. */
  logoUrl?: string;
  /** Where the card leads (the partner's site). Opens in a new tab. Without it the card is not a link. */
  href?: string;
  /** For a logo that looks small next to the others (a square one, or one with fine print): `large` lets it fill
   *  more of its card's height, `xlarge` almost all of it. */
  logoSize?: 'normal' | 'large' | 'xlarge';
}

const LOGO_HEIGHT = { normal: 'max-h-14', large: 'max-h-20', xlarge: 'max-h-22' };

export interface LogoCarouselProps {
  items: readonly LogoCarouselItem[];
  /** Override the built-in "Pause" / "Play" / "(opens in a new tab)" text. */
  labels?: { pause?: string; play?: string; newTab?: string };
  /** Seconds a card takes to cross, so a short list moves at the same speed as a long one. Default 5. */
  secondsPerItem?: number;
  className?: string;
}

const TEXT = {
  en: { pause: 'Pause', play: 'Play', newTab: '(opens in a new tab)' },
  fr: { pause: 'Pause', play: 'Lecture', newTab: '(s’ouvre dans un nouvel onglet)' },
};

// A strip of partner or client logos that scrolls on its own, endlessly. The list is laid out twice and the track
// slid by half its width, so the loop has no seam; a short list is repeated first so one run always fills the row.
// The strip holds still while the pointer is on the logos or the keyboard focus is on one of their links, has a
// Pause button of its own (motion that lasts over 5 seconds must be stoppable, WCAG 2.2.2), and stands still as a
// centred wrap for people who asked the system for less motion (.logo-carousel-* in styles.css). The button sits
// outside the moving part on purpose: pressing Play restarts the strip at once, even with the pointer still on it.
// Only the first run is real: the copies that make the loop are hidden from screen readers and the keyboard, but a
// pointer can still click them (not `inert`, which would leave most of the cards on screen dead to the mouse).
export function LogoCarousel({ items, labels, secondsPerItem = 5, className = '' }: LogoCarouselProps) {
  const t = { ...useUiText(TEXT), ...labels };
  const [paused, setPaused] = useState(false);
  const run = useMemo(() => {
    const copies = items.length ? Math.max(1, Math.ceil(10 / items.length)) : 0;
    return Array.from({ length: copies }, () => items).flat();
  }, [items]);
  if (!items.length) return null;

  const card = (item: LogoCarouselItem, key: string, hidden: boolean) => {
    const face = item.logoUrl ? (
      <img src={item.logoUrl} alt={item.name} loading="lazy" className={`max-w-full ${LOGO_HEIGHT[item.logoSize ?? 'normal']} object-contain`} />
    ) : (
      <span className="font-heading font-extrabold text-lg text-center leading-tight text-(--premium-black) dark:text-white">
        {item.name}
      </span>
    );
    const box =
      'w-44 h-24 px-5 grid place-items-center rounded-xl bg-white dark:bg-(--premium-steel-grey) border border-gray-200 dark:border-white/10';
    return (
      <li key={key} className="shrink-0" {...(hidden ? { 'aria-hidden': true } : {})}>
        {item.href ? (
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={hidden ? -1 : undefined}
            className={`${box} hover:border-(--premium-red) dark:hover:border-(--premium-red) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--premium-red) motion-safe:transition-colors`}
          >
            {face}
            <span className="sr-only"> {t.newTab}</span>
          </a>
        ) : (
          <div className={box}>{face}</div>
        )}
      </li>
    );
  };

  return (
    <div className={`logo-carousel ${className}`} data-paused={paused || undefined}>
      <div className="logo-carousel-viewport overflow-hidden">
        <div className="logo-carousel-track flex w-max" style={{ animationDuration: `${items.length * secondsPerItem}s` }}>
          <ul className="flex gap-4 pr-4">{run.map((item, i) => card(item, `a${i}`, i >= items.length))}</ul>
          <ul className="logo-carousel-copy flex gap-4 pr-4" aria-hidden="true">
            {run.map((item, i) => card(item, `b${i}`, true))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(p => !p)}
        aria-pressed={paused}
        className="logo-carousel-toggle mt-4 ml-auto flex items-center gap-2 rounded px-2 py-1 font-heading font-bold text-sm text-gray-600 dark:text-gray-300 hover:text-(--premium-red) dark:hover:text-white"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {paused ? <path d="M7 4.5v15l12-7.5z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
        </svg>
        {paused ? t.play : t.pause}
      </button>
    </div>
  );
}
