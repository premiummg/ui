import { useLayoutEffect, useRef, type ChangeEvent } from 'react';
import { Input, type InputProps } from '../Input';

// The digits and one decimal point of what was typed, at most two decimals: "25,000.507" is "25000.50".
export function cleanMoneyText(text: string): string {
  const cleaned = text.replace(/[^\d.]/g, '');
  const dot = cleaned.indexOf('.');
  if (dot === -1) return cleaned;
  return `${cleaned.slice(0, dot)}.${cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2)}`;
}

// A clean amount as it is shown: "25000.5" is "25,000.5". The decimals are left as typed (the person is still typing
// them), and a trailing point stays ("1,234.").
export function groupMoneyText(raw: string): string {
  if (!raw) return '';
  const [whole, decimals] = raw.split('.');
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimals !== undefined ? `${grouped || '0'}.${decimals}` : grouped;
}

// How many digits (and the point) come before a position of a text: what a caret keeps when commas come and go.
function significantBefore(text: string, position: number): number {
  return text.slice(0, position).replace(/[^\d.]/g, '').length;
}

function positionAfter(text: string, significant: number): number {
  if (significant <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d.]/.test(text[i])) seen++;
    if (seen === significant) return i + 1;
  }
  return text.length;
}

type MoneyInputProps = InputProps & {
  wrapperClassName?: string;
  // With the thousands grouped while typing (25,000): `value` is the clean amount ("25000.5", or a number) and
  // `onValueChange` gets it back clean on every keystroke, so the form never sees the commas.
  grouped?: boolean;
  onValueChange?: (raw: string) => void;
};

// An amount in dollars: the field with a "$" in front. By default a number field with two decimals and no
// negatives; `grouped` shows the thousands separated as they are typed (see above). Every native attribute passes
// through to the <input> (react-hook-form's register() included, without `grouped`). `wrapperClassName` sizes the
// field (max-w-xs).
export function MoneyInput({ className = '', wrapperClassName = '', type = 'number', grouped = false, onValueChange, value, onChange, ...rest }: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  // Where the caret goes once the grouped text is drawn: after the same number of digits it was after.
  const caret = useRef<number | null>(null);
  const shown = grouped ? groupMoneyText(cleanMoneyText(value == null ? '' : String(value))) : value;

  useLayoutEffect(() => {
    if (!grouped || caret.current == null || !inputRef.current) return;
    const at = positionAfter(inputRef.current.value, caret.current);
    caret.current = null;
    if (document.activeElement === inputRef.current) inputRef.current.setSelectionRange(at, at);
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (grouped) {
      caret.current = significantBefore(e.target.value, e.target.selectionStart ?? e.target.value.length);
      onValueChange?.(cleanMoneyText(e.target.value));
    }
    onChange?.(e);
  };

  const numeric = !grouped && type === 'number' ? { step: '0.01', min: '0' } : {};
  // A ref passed by the caller (react-hook-form's register()) still reaches the <input>.
  const { ref: callerRef, ...inputRest } = rest as typeof rest & { ref?: React.Ref<HTMLInputElement> };
  const setRef = (el: HTMLInputElement | null) => {
    inputRef.current = el;
    if (typeof callerRef === 'function') callerRef(el);
    else if (callerRef && typeof callerRef === 'object') (callerRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
  };
  return (
    <div className={`relative ${wrapperClassName}`.trim()}>
      <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 font-heading font-bold text-gray-400">$</span>
      <Input
        type={grouped ? 'text' : type}
        inputMode={grouped ? 'decimal' : undefined}
        {...numeric}
        placeholder="0.00"
        {...inputRest}
        ref={setRef}
        value={shown}
        onChange={grouped || onChange ? handleChange : undefined}
        className={`input-field pl-7 font-heading tabular-nums ${className}`.trim()}
      />
    </div>
  );
}
