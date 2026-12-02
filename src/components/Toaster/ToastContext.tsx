import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

export interface ToastContextValue {
  toasts: Toast[];
  toast: (message: string, type?: ToastType) => void;
  dismiss: (id: string) => void;
  // While the pointer or the keyboard focus is on a toast it stays; when they leave, it goes a few seconds later.
  hold?: (id: string) => void;
  release?: (id: string) => void;
}

// How long a toast stays: long enough to read it. About 60 ms a character on top of 2 s, never under 4 s (8 s for an
// error, which is what somebody most needs to read) and never over 15 s. "Saved" goes after 4 s; an error of two
// sentences (some 120 characters) stays about 9 s.
export function toastDuration(message: string, type: ToastType): number {
  const floor = type === 'error' ? 8000 : 4000;
  return Math.min(15000, Math.max(floor, 2000 + message.length * 60));
}
// What is left of a toast once the pointer or the focus leaves it.
const AFTER_RELEASE_MS = 3000;

// Two contexts: the actions never change, the list changes with every toast. A component that only calls toast() reads
// the first and is not drawn again each time a toast appears or goes; only the Toaster reads the list.
type ToastActions = Pick<ToastContextValue, 'toast' | 'dismiss'> & Required<Pick<ToastContextValue, 'hold' | 'release'>>;
const ToastActionsContext = createContext<ToastActions & { latest: { current: Toast[] } }>({
  toast: () => {},
  dismiss: () => {},
  hold: () => {},
  release: () => {},
  latest: { current: [] },
});
const ToastListContext = createContext<Toast[]>([]);

// `toasts` here is the list as it is when read, not a value that redraws the caller when it changes: a component that
// shows the toasts uses useToastList.
export function useToast(): ToastContextValue {
  const { toast, dismiss, hold, release, latest } = useContext(ToastActionsContext);
  return useMemo(() => ({ toast, dismiss, hold, release, get toasts() { return latest.current; } }), [toast, dismiss, hold, release, latest]);
}

// The toasts on screen, redrawing the caller whenever one appears or goes (the Toaster).
export function useToastList(): Toast[] {
  return useContext(ToastListContext);
}

let counter = 0;

// Non-component code (an axios interceptor, a top-level error handler) can't
// call useToast - but a response every page handles the same way (a rate
// limit, a lost connection) belongs on screen once, from the one place that
// sees every response, not repeated in each caller's catch block. The
// provider registers itself here on mount; before that, and after unmount,
// this is a no-op rather than a crash.
let externalToast: ((message: string, type: ToastType) => void) | null = null;

export function emitToast(message: string, type: ToastType = 'info') {
  externalToast?.(message, type);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latest = useRef<Toast[]>(toasts);

  const dismiss = useCallback((id: string) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast-${++counter}`;
    setToasts(prev => [...prev, { id, type, message }]);
    timers.current[id] = setTimeout(() => dismiss(id), toastDuration(message, type));
  }, [dismiss]);

  const hold = useCallback((id: string) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
  }, []);

  const release = useCallback((id: string) => {
    if (!latest.current.some(t => t.id === id)) return;
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => dismiss(id), AFTER_RELEASE_MS);
  }, [dismiss]);

  useEffect(() => {
    externalToast = toast;
    return () => { externalToast = null; };
  }, [toast]);

  // Timers still pending when the provider goes away would call setState on nothing.
  useEffect(() => {
    const pending = timers.current;
    return () => { Object.values(pending).forEach(clearTimeout); };
  }, []);

  latest.current = toasts;
  const actions = useMemo(() => ({ toast, dismiss, hold, release, latest }), [toast, dismiss, hold, release]);

  return (
    <ToastActionsContext.Provider value={actions}>
      <ToastListContext.Provider value={toasts}>
        {children}
      </ToastListContext.Provider>
    </ToastActionsContext.Provider>
  );
}
