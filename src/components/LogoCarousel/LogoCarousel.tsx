import { useUiText } from '../../lib/i18n';
import { AutoScrollStrip } from '../AutoScrollStrip';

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
  en: { newTab: '(opens in a new tab)' },
  fr: { newTab: '(s’ouvre dans un nouvel onglet)' },
};

// A strip of partner or client logos that scrolls on its own, endlessly (AutoScrollStrip does the moving, the
// pausing and the loop). A card with `href` is a link; in the copies that make the loop it stays clickable but out
// of the tab order.
export function LogoCarousel({ items, labels, secondsPerItem = 5, className = '' }: LogoCarouselProps) {
  const t = { ...useUiText(TEXT), ...labels };

  const card = (item: LogoCarouselItem, hidden: boolean) => {
    const face = item.logoUrl ? (
      <img src={item.logoUrl} alt={item.name} loading="lazy" className={`max-w-full ${LOGO_HEIGHT[item.logoSize ?? 'normal']} object-contain`} />
    ) : (
      <span className="font-heading font-extrabold text-lg text-center leading-tight text-(--premium-black) dark:text-white">
        {item.name}
      </span>
    );
    const box =
      'w-44 h-24 px-5 grid place-items-center rounded-xl bg-white dark:bg-(--premium-steel-grey) border border-gray-200 dark:border-white/10';
    return item.href ? (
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
    );
  };

  return (
    <AutoScrollStrip
      items={items}
      renderItem={card}
      labels={{ pause: labels?.pause, play: labels?.play }}
      secondsPerItem={secondsPerItem}
      className={`logo-carousel ${className}`}
    />
  );
}
