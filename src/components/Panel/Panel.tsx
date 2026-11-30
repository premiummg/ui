import type { ReactNode } from 'react';
import { Card } from '../Card';

export interface PanelProps {
  title: string;
  // A control on the right of the heading (a segmented control, a "View all").
  aside?: ReactNode;
  children: ReactNode;
  // The heading's id, for an aria-labelledby on what the panel holds.
  id?: string;
  className?: string;
  bodyClassName?: string;
}

// A section of a page: a card with the bracketed heading and an optional control on its right. The overviews, a
// project's tabs and the detail pages build their sections from it, so a section reads the same everywhere.
export function Panel({ title, aside, children, id, className = '', bodyClassName = '' }: PanelProps) {
  return (
    <Card padding={false} className={`flex flex-col overflow-hidden ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4">
        <div className="pmg-bracket">
          <h2 id={id} className="font-heading font-extrabold text-base text-gray-900 dark:text-gray-100">{title}</h2>
        </div>
        {aside}
      </div>
      <div className={`flex-1 flex flex-col ${bodyClassName}`}>{children}</div>
    </Card>
  );
}
