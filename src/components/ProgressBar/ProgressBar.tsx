// The colors a bar takes, the same on every page: approved work in the brand's dark red, materials in steel, equipment a
// lighter grey, past what was planned in attention amber, and what still waits for a decision hatched in amber at the
// brand's 45 degrees (so it reads apart from approved without a second hue).
export const BAR_TONES = {
  approved: 'bg-(--premium-red-dark) dark:bg-(--premium-red)',
  steel: 'bg-(--premium-steel-grey) dark:bg-gray-300',
  equipment: 'bg-gray-400 dark:bg-gray-500',
  over: 'bg-(--premium-orange)',
  pending: 'bg-[image:repeating-linear-gradient(45deg,#FAAD00_0_3px,#FFE3A3_3px_6px)] dark:bg-[image:repeating-linear-gradient(45deg,#FAAD00_0_3px,#FAAD0059_3px_6px)]',
} as const;

export type BarTone = keyof typeof BAR_TONES;

export interface ProgressBarProps {
  // How full: 0 to 1 (anything outside is held to it).
  ratio: number;
  tone?: BarTone;
  // Instead of a tone: the classes of the fill.
  className?: string;
  // What the bar measures, read out with its percent. Without it the bar is decoration next to figures that say it.
  label?: string;
}

// A thin bar of how much of a whole is done (recovered of a cost, hours of an estimate).
export function ProgressBar({ ratio, tone = 'approved', className, label }: ProgressBarProps) {
  const held = Math.min(Math.max(ratio, 0), 1);
  const a11y = label
    ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(held * 100) }
    : { 'aria-hidden': true };
  return (
    <span {...a11y} className="block h-2 rounded-full bg-gray-100 dark:bg-white/10">
      <span className={`block h-2 rounded-full ${className ?? BAR_TONES[tone]}`} style={{ width: `${held * 100}%` }} />
    </span>
  );
}

export interface ShareBarProps {
  // The shares, in order: each a value and its color (a tone, classes, or a CSS color).
  parts: { value: number; tone?: BarTone; className?: string; color?: string }[];
  // What the bar shows, read out as an image. Without it the bar is decoration next to figures that say it.
  label?: string;
  height?: string;
}

// A thin bar of shares that add up to the whole (overtime against regular, timesheets by status, PO value by status).
export function ShareBar({ parts, label, height = 'h-2' }: ShareBarProps) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return <div aria-hidden="true" className={`${height} rounded-full bg-gray-100 dark:bg-white/10`} />;
  const shown = parts.filter(p => p.value > 0);
  return (
    <div role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`flex gap-0.5 ${height}`}>
      {shown.map((p, i) => (
        <div
          key={i}
          className={`${p.className ?? (p.tone ? BAR_TONES[p.tone] : '')} ${i === 0 ? 'rounded-l-full' : ''} ${i === shown.length - 1 ? 'rounded-r-full' : ''}`}
          style={{ width: `${(p.value / total) * 100}%`, backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}
