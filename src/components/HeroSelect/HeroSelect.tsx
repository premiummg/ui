import { useId } from 'react';
import { FiChevronDown } from 'react-icons/fi';

export interface HeroSelectOption {
  value: string;
  label: string;
}

export interface HeroSelectProps {
  // Always shown inside the control, before the value ("Company  All"): a filter in the band is never just a value.
  label: string;
  // '' = no choice, shown as `allLabel`.
  value: string;
  options: HeroSelectOption[];
  onChange: (value: string) => void;
  // The text of the no-choice option. Leave it out for a select that always has a value.
  allLabel?: string;
  disabled?: boolean;
  className?: string;
}

// A compact filter for the bold red band (PageHeader), next to MonthNav and WeekNav with variant="hero": white on a
// darkened, outlined pill, its label always visible. It is the real <select> laid over the pill, so the keyboard, the
// screen reader and the phone's own picker all work as they do for any select.
export function HeroSelect({ label, value, options, onChange, allLabel, disabled = false, className = '' }: HeroSelectProps) {
  const id = useId();
  const current = value === '' ? allLabel ?? '' : options.find(o => o.value === value)?.label ?? '';
  return (
    <div
      className={`relative inline-flex items-center gap-2 h-9 pointer-coarse:h-11 pl-3 pr-2.5 rounded-lg border border-white/30 bg-black/20 text-sm text-white focus-within:ring-2 focus-within:ring-white/70 ${disabled ? 'opacity-50' : 'hover:bg-black/30'} transition ${className}`}
    >
      <label htmlFor={id} className="text-white/80 select-none">{label}</label>
      <span aria-hidden="true" className="font-semibold max-w-48 truncate">{current}</span>
      <FiChevronDown aria-hidden="true" size={14} className="text-white/80 shrink-0" />
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      >
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
