import { ReactNode } from 'react';

export interface QuoteCardProps {
  quote: ReactNode;
  name: ReactNode;
  className?: string;
}

// A short customer quote with the brand's own corner bracket (`.pmg-bracket`,
// BRAND.md pg. 12/16/22) hanging off the top-left of the blockquote, rather
// than a generic quotation mark. Side by side in a grid, or moving in a
// QuoteCarousel (which stops under the pointer so a quote can be read still).
export function QuoteCard({ quote, name, className = '' }: QuoteCardProps) {
  return (
    <figure
      className={`h-full rounded-2xl p-7 bg-white dark:bg-(--premium-dark-grey) border border-gray-200 dark:border-white/10 ${className}`}
    >
      <blockquote className="pmg-bracket font-heading font-bold text-lg leading-snug text-(--premium-black) dark:text-white">
        {quote}
      </blockquote>
      <figcaption className="text-sm text-gray-500 dark:text-gray-400 mt-4 pl-4.5">{name}</figcaption>
    </figure>
  );
}
