import { FiChevronRight } from 'react-icons/fi';
import { TextButton } from '../TextButton';

export interface BreadcrumbItem {
  label: string;
  // What going back to it does. The last item is where one is, and is never a button.
  onClick?: () => void;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  // What the trail is the path of ("Attachments"), for the navigation landmark.
  ariaLabel: string;
  className?: string;
}

// The path to where one is, each step back a button: the top, then each level down to this one.
export function Breadcrumbs({ items, ariaLabel, className = '' }: BreadcrumbsProps) {
  return (
    <nav aria-label={ariaLabel} className={`flex flex-wrap items-center gap-1 text-sm ${className}`}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <span key={`${i}-${item.label}`} className="inline-flex items-center gap-1">
            {i > 0 && <FiChevronRight size={13} className="text-gray-400" aria-hidden="true" />}
            {last || !item.onClick
              ? <span aria-current={last ? 'location' : undefined} className={last ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}>{item.label}</span>
              : <TextButton tone="accent" onClick={item.onClick}>{item.label}</TextButton>}
          </span>
        );
      })}
    </nav>
  );
}
