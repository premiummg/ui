import { useMemo, useState } from 'react';
import {
  format, startOfMonth, startOfWeek, endOfWeek, endOfMonth, addDays, addMonths, subMonths, isSameMonth, isAfter, parseISO,
} from 'date-fns';
import type { Locale } from 'date-fns';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useUiText, useUiLocale } from '../../lib/i18n';
import { usePopover } from '../../hooks/usePopover';
import { usePopoverSide } from '../../hooks/usePopoverSide';
import { POPOVER_PANEL } from '../../lib/popoverPanel';

// One day to look at, the third of MonthNav and WeekNav: arrows step one day back or forward, and the date opens a
// month calendar to jump to any day. Days after today cannot be picked. Days with nothing in them (when `days` lists
// the ones that have something) are drawn faint but can still be picked: an empty day is a real answer too.
export interface DayNavProps {
  // null = today; 'YYYY-MM-DD' = a specific day.
  value: string | null;
  // The days that have data, drawn normally; the others are faint. Leave it out to draw every day the same.
  days?: string[];
  fetching?: boolean;
  onChange: (day: string | null) => void;
  // Which edge the dropdown hangs from (see WeekNav).
  align?: 'left' | 'right';
  // 'hero': white on a bold colored band, like MonthNav and WeekNav.
  variant?: 'default' | 'hero';
  locale?: Locale;
  // The "Today" footer button text.
  todayLabel?: string;
}

const TEXT = { en: { today: 'Today' }, fr: { today: "Aujourd'hui" } };

const toStr = (d: Date) => format(d, 'yyyy-MM-dd');

function buildRows(month: Date): Date[][] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const rows: Date[][] = [];
  for (let cur = start; cur <= end; cur = addDays(cur, 7)) rows.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
  return rows;
}

export function DayNav({ value, days, fetching = false, onChange, align = 'right', variant = 'default', locale: localeIn, todayLabel }: DayNavProps) {
  const tx = useUiText(TEXT);
  const uiLocale = useUiLocale();
  const locale = localeIn ?? uiLocale;
  const today = toStr(new Date());
  const shown = value ?? today;
  const withData = useMemo(() => (days ? new Set(days) : null), [days]);

  const [viewMonth, setViewMonth] = useState<Date>(() => parseISO(shown));
  const { open, setOpen, ref: containerRef, close } = usePopover<HTMLDivElement>();
  const { side, panelRef } = usePopoverSide(open, containerRef, align);

  const pick = (day: string) => onChange(day >= today ? null : day);
  const goPrev = () => pick(toStr(addDays(parseISO(shown), -1)));
  const goNext = () => pick(toStr(addDays(parseISO(shown), 1)));

  const openPicker = () => {
    if (fetching) return;
    setViewMonth(parseISO(shown));
    setOpen((o) => !o);
  };

  const dayLabels = useMemo(
    () => Array.from({ length: 7 }, (_, i) => format(addDays(startOfWeek(new Date(2024, 0, 1), { weekStartsOn: 1 }), i), 'EEE', { locale }).slice(0, 2)),
    [locale],
  );
  const rows = useMemo(() => buildRows(viewMonth), [viewMonth]);
  const nextMonthDisabled = isSameMonth(viewMonth, new Date()) || isAfter(viewMonth, new Date());

  const btnCls = 'w-7 h-7 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 transition disabled:opacity-30 disabled:cursor-not-allowed';
  const triggerBtnCls = variant === 'hero'
    ? 'w-7 h-7 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/15 transition disabled:opacity-30 disabled:cursor-not-allowed'
    : btnCls;
  const triggerLabelCls = variant === 'hero'
    ? 'font-heading font-bold text-sm text-white min-w-[130px] text-center px-2 py-1 rounded-lg hover:bg-white/15 transition select-none'
    : 'text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[130px] text-center px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition select-none';

  return (
    <div ref={containerRef} className="relative inline-block">
      <div className={`flex items-center gap-1 ${variant === 'hero' ? 'bg-white/15 rounded-lg p-0.5' : ''}`}>
        <button type="button" onClick={goPrev} disabled={fetching} className={triggerBtnCls} aria-label={format(addDays(parseISO(shown), -1), 'PPP', { locale })}>
          <FiChevronLeft size={14} />
        </button>
        <button type="button" onClick={openPicker} className={triggerLabelCls} aria-haspopup="dialog" aria-expanded={open}>
          {fetching ? '…' : format(parseISO(shown), 'EEE, MMM d, yyyy', { locale })}
        </button>
        <button type="button" onClick={goNext} disabled={value === null || fetching} className={triggerBtnCls} aria-label={format(addDays(parseISO(shown), 1), 'PPP', { locale })}>
          <FiChevronRight size={14} />
        </button>
      </div>

      {open && (
        <div ref={panelRef} className={`absolute mt-2 ${side === 'left' ? 'left-0' : 'right-0'} z-50 w-72 bg-white dark:bg-(--premium-dark-grey) border border-gray-100 dark:border-white/10 ${POPOVER_PANEL} overflow-hidden`}>
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <button type="button" onClick={() => setViewMonth((m) => subMonths(m, 1))} className={btnCls}>
              <FiChevronLeft size={14} />
            </button>
            <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 select-none">{format(viewMonth, 'MMMM yyyy', { locale })}</span>
            <button type="button" onClick={() => setViewMonth((m) => addMonths(m, 1))} disabled={nextMonthDisabled} className={btnCls}>
              <FiChevronRight size={14} />
            </button>
          </div>
          <div className="px-3 pb-3">
            <div className="grid grid-cols-7 mb-1">
              {dayLabels.map((d) => (
                <div key={d} className="text-center text-[10px] font-semibold text-gray-300 dark:text-gray-600 py-1 tracking-wide uppercase">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {rows.flat().map((day) => {
                const str = toStr(day);
                const future = str > today;
                const sel = str === shown;
                const empty = withData !== null && !withData.has(str);
                const inMonth = isSameMonth(day, viewMonth);
                return (
                  <button
                    type="button"
                    key={str}
                    disabled={future}
                    onClick={() => { pick(str); close(); }}
                    aria-pressed={sel}
                    aria-label={format(day, 'PPP', { locale })}
                    className={`py-1.5 rounded-lg text-xs font-medium transition ${
                      future
                        ? 'text-gray-200 dark:text-gray-700 cursor-not-allowed'
                        : sel
                        ? 'text-white shadow-sm'
                        : str === today
                        ? 'text-(--premium-red) dark:text-red-400 ring-1 ring-(--premium-red)/40 dark:ring-red-500/40'
                        : empty || !inMonth
                        ? 'text-gray-300 dark:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/5'
                        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5'
                    }`}
                    style={sel ? { backgroundColor: 'var(--premium-red)' } : undefined}
                  >
                    {format(day, 'd')}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-end px-4 py-2.5 border-t border-gray-100 dark:border-white/10">
            <button
              type="button"
              onClick={() => { onChange(null); close(); }}
              disabled={value === null}
              className="text-xs font-semibold transition hover:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ color: 'var(--premium-red)' }}
            >
              {todayLabel ?? tx.today}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
