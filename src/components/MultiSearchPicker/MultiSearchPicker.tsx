import { FiX } from 'react-icons/fi';
import { SearchPicker, type PickerGroup, type PickerItem } from '../SearchPicker/SearchPicker';
import { IconButton } from '../IconButton';
import { useUiText } from '../../lib/i18n';

export interface MultiSearchPickerProps {
  // Every choice, grouped (a division under its company); the ones picked are listed below, not offered again.
  groups: PickerGroup[];
  // The ids picked, in the order they were.
  value: string[];
  onChange: (ids: string[]) => void;
  placeholder: string;
  // Shown when nothing is left to pick. Defaults to "No other choice" (French in French).
  emptyText?: string;
  // How a picked one reads in the list (and in its remove button's name): its label and its group by default.
  nameOf?: (item: PickerItem, group: string | undefined) => string;
  // The accessible name of a picked one's remove button. Defaults to "Remove {name}" (French in French).
  removeLabel?: (name: string) => string;
  // The search box's id, so a visible label can point at it (htmlFor).
  id?: string;
  disabled?: boolean;
}

const TEXT = {
  en: { empty: 'No other choice', remove: (name: string) => `Remove ${name}` },
  fr: { empty: 'Aucun autre choix', remove: (name: string) => `Retirer ${name}` },
};

// Picks several from a long grouped list: found by name in a SearchPicker, then listed below it, each with a button to
// take it off. The shape of "Also works in" (divisions of a person) and of the divisions a payroll pause covers.
export function MultiSearchPicker({ groups, value, onChange, placeholder, emptyText, nameOf, removeLabel, id, disabled }: MultiSearchPickerProps) {
  const tx = useUiText(TEXT);
  const picked = new Set(value);
  const offered = groups
    .map(g => ({ ...g, items: g.items.filter(i => !picked.has(i.id)) }))
    .filter(g => g.items.length > 0);
  // The picked ones in the order they were picked, each with the group it is in.
  const found = new Map<string, { item: PickerItem; group: string | undefined }>();
  for (const g of groups) for (const item of g.items) if (picked.has(item.id)) found.set(item.id, { item, group: g.label });
  const name = (item: PickerItem, group: string | undefined) => (nameOf ? nameOf(item, group) : group ? `${item.label} (${group})` : item.label);

  return (
    <div>
      {!disabled && (
        <SearchPicker
          id={id}
          groups={offered}
          placeholder={placeholder}
          emptyText={emptyText ?? tx.empty}
          value={null}
          onChange={item => { if (item && !picked.has(item.id)) onChange([...value, item.id]); }}
        />
      )}
      {found.size > 0 && (
        <ul className="mt-2 space-y-1.5">
          {value.filter(v => found.has(v)).map(v => {
            const { item, group } = found.get(v)!;
            const text = name(item, group);
            return (
              <li key={v} className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-white/10 bg-gray-50 dark:bg-(--premium-steel-grey) px-3 py-1.5 text-sm text-gray-800 dark:text-gray-100">
                <span className="truncate">{text}</span>
                <IconButton tone="danger" disabled={disabled} aria-label={(removeLabel ?? tx.remove)(text)} onClick={() => onChange(value.filter(x => x !== v))}>
                  <FiX size={14} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
