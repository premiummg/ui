import type { ReactNode } from 'react';
import { Reveal } from '../Reveal';

export interface ValueListItem {
  /** The value's name, shown in capitals (Respect, Protect...). */
  name: string;
  /** One line on what it means. */
  body: string;
  /** Its icon, about 24px (any element: an svg, a react-icons icon). */
  icon?: ReactNode;
}

export interface ValueListProps {
  items: ValueListItem[];
  /** Show 01, 02... at the end of each row. Default true. */
  numbered?: boolean;
  className?: string;
}

// A company's core values as rows, after the Vision · Mission · Values sheet: a red block cut at the brand's 45
// degrees holding the icon (MAIN and SECONDARY red in turn, brand book pg. 12), the name in spaced capitals, what it
// means, and its number. The rows come in one after the other as they scroll into view. On hover a row slides a
// little to the right and lifts, its red block widens and the icon tilts, the name and the number turn red, and a
// red line runs along its base. The hover sits on a row inside the Reveal, so it answers at once instead of taking
// on the reveal's 700 ms and delay. People who asked for less motion get the colour changes only.
export function ValueList({ items, numbered = true, className = '' }: ValueListProps) {
  if (!items.length) return null;
  return (
    <ol className={`flex flex-col gap-3 ${className}`}>
      {items.map((v, i) => (
        <li key={v.name}>
          <Reveal delay={i * 90}>
            <div className="group relative flex items-stretch overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-(--premium-dark-grey) motion-safe:transition-[transform,box-shadow,border-color] motion-safe:duration-300 motion-safe:ease-out hover:border-[#E62027]/40 hover:shadow-lg motion-safe:hover:translate-x-1.5">
              <span
                aria-hidden="true"
                className={`w-16 shrink-0 grid place-items-center pr-2 text-white [clip-path:polygon(0_0,100%_0,calc(100%-14px)_100%,0_100%)] motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out group-hover:w-20 sm:w-20 sm:group-hover:w-24 ${
                  i % 2 ? 'bg-(--premium-red-dark)' : 'bg-(--premium-red)'
                }`}
              >
                <span className="grid place-items-center text-2xl motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-115 group-hover:-rotate-6">
                  {v.icon}
                </span>
              </span>
              <div
                className={`flex-1 grid gap-x-8 gap-y-1 px-5 py-4 sm:items-center sm:py-5 ${
                  numbered ? 'sm:grid-cols-[10rem_1fr_auto]' : 'sm:grid-cols-[10rem_1fr]'
                }`}
              >
                <span className="font-heading font-extrabold uppercase tracking-[0.18em] text-[15px] text-(--premium-black) dark:text-white motion-safe:transition-colors group-hover:text-(--premium-red-dark) dark:group-hover:text-[#F0797D]">
                  {v.name}
                </span>
                <span className="text-[15px] leading-snug text-gray-600 dark:text-gray-300">{v.body}</span>
                {numbered && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:block font-heading font-bold text-sm tabular-nums text-gray-300 dark:text-white/25 motion-safe:transition-colors group-hover:text-(--premium-red)"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                )}
              </div>
              <span
                aria-hidden="true"
                className="absolute left-0 bottom-0 h-0.5 w-full origin-left scale-x-0 bg-(--premium-red) motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out group-hover:scale-x-100"
              />
            </div>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}
