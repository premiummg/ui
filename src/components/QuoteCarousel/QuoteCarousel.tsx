import type { ReactNode } from 'react';
import { AutoScrollStrip } from '../AutoScrollStrip';
import { QuoteCard } from '../QuoteCard';

export interface QuoteCarouselItem {
  quote: ReactNode;
  name: ReactNode;
}

export interface QuoteCarouselProps {
  items: readonly QuoteCarouselItem[];
  /** Override the built-in "Pause" / "Play" text. */
  labels?: { pause?: string; play?: string };
  /** Seconds per quote for one full run. Default 12: slow enough to read a quote as it passes. */
  secondsPerItem?: number;
  className?: string;
}

// Customer quotes as a row that scrolls on its own, endlessly (AutoScrollStrip does the moving, the pausing and the
// loop). Each quote is a QuoteCard of a fixed width, all as tall as the tallest. The row stops under the pointer, so
// a quote can be read standing still, and the Pause button stops it for good.
export function QuoteCarousel({ items, labels, secondsPerItem = 12, className = '' }: QuoteCarouselProps) {
  return (
    <AutoScrollStrip
      items={items}
      renderItem={item => <QuoteCard quote={item.quote} name={item.name} />}
      itemClassName="shrink-0 w-[min(22rem,80vw)]"
      labels={labels}
      secondsPerItem={secondsPerItem}
      minItems={6}
      className={`quote-carousel ${className}`}
    />
  );
}
