import { useUiText } from '../../lib/i18n';
import { FiCheck, FiAlertTriangle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import { useToast, useToastList, ToastType } from './ToastContext';

// Steel Grey is the brand book's own answer for dark chrome - a near-black
// with a blue cast appears nowhere in the brand. The coloured left edge is
// the fastest read of which variant just arrived, whether or not you're
// looking straight at it.
const CONFIG: Record<ToastType, { bg: string; icon: React.ReactNode }> = {
  success: {
    bg: 'bg-(--premium-steel-grey) border-l-4 border-green-500',
    icon: <FiCheck size={15} className="text-green-400 shrink-0" />,
  },
  error: {
    bg: 'bg-(--premium-steel-grey) border-l-4 border-(--premium-red)',
    icon: <FiAlertTriangle size={15} className="text-red-400 shrink-0" />,
  },
  warning: {
    bg: 'bg-(--premium-steel-grey) border-l-4 border-(--premium-orange)',
    icon: <FiAlertCircle size={15} className="text-amber-400 shrink-0" />,
  },
  info: {
    bg: 'bg-(--premium-steel-grey) border-l-4 border-gray-400',
    icon: <FiInfo size={15} className="text-gray-300 shrink-0" />,
  },
};

// Reads from the `ToastProvider` context (wrap the app in it once, mount
// this once, call `useToast().toast(...)` anywhere). `@keyframes toast-in`
// ships in this package's styles.css.
// The container is always mounted: a screen reader only announces what is added to a live region that
// was already there, so one created together with its first toast would stay silent.
const TEXT = { en: { dismiss: 'Dismiss' }, fr: { dismiss: 'Fermer' } };

export function Toaster({ dismissLabel: dismissIn }: { dismissLabel?: string } = {}) {
  const tx = useUiText(TEXT);
  const dismissLabel = dismissIn ?? tx.dismiss;
  const { dismiss, hold, release } = useToast();
  const toasts = useToastList();

  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 left-4 right-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
      {toasts.map(t => {
        const { bg, icon } = CONFIG[t.type] ?? CONFIG.info;
        return (
          <div
            key={t.id}
            className={`${bg} text-white rounded-lg shadow-xl px-4 py-3 flex items-center gap-3 pointer-events-auto animate-in`}
            style={{ animation: 'toast-in 0.2s ease-out' }}
            // Kept while somebody is reading it (pointer on it, or the focus on its button).
            onMouseEnter={() => hold?.(t.id)}
            onMouseLeave={() => release?.(t.id)}
            onFocus={() => hold?.(t.id)}
            onBlur={() => release?.(t.id)}
          >
            {icon}
            <p className="text-sm flex-1 leading-snug">{t.message}</p>
            <button
              onClick={() => dismiss(t.id)}
              aria-label={dismissLabel}
              className="text-gray-400 hover:text-white transition shrink-0"
            >
              <FiX size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
