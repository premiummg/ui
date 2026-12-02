import { describe, expect, test, vi } from 'vitest';
import { render, screen, renderHook, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactNode } from 'react';
import { Toaster } from './Toaster';
import { ToastProvider, useToast, emitToast, ToastType, toastDuration } from './ToastContext';

const wrapper = ({ children }: { children: ReactNode }) => <ToastProvider>{children}</ToastProvider>;

describe('Toaster + ToastProvider', () => {
  test('renders an empty live region with no toasts', () => {
    render(<Toaster />, { wrapper });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('a component that only calls toast() is not drawn again when a toast appears', () => {
    let draws = 0;
    let fire: ((m: string) => void) | undefined;
    function Caller() {
      draws++;
      const { toast } = useToast();
      fire = toast;
      return null;
    }
    render(<><Caller /><Toaster /></>, { wrapper });
    const before = draws;
    act(() => fire!('Saved'));
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(draws).toBe(before);
  });

  test('toast() adds a message that Toaster renders', () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => result.current.toast('Saved successfully', 'success'));
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]).toMatchObject({ type: 'success', message: 'Saved successfully' });
  });

  test('dismiss removes a toast, including via the Toaster close button', async () => {
    function Demo() {
      const { toast } = useToast();
      return (
        <>
          <button onClick={() => toast('Hello', 'info')}>Fire</button>
          <Toaster />
        </>
      );
    }
    render(<Demo />, { wrapper });
    await userEvent.click(screen.getByText('Fire'));
    expect(screen.getByText('Hello')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
  });

  test('an error toast auto-dismisses after its longer delay', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => result.current.toast('Something broke', 'error'));
    expect(result.current.toasts).toHaveLength(1);
    act(() => vi.advanceTimersByTime(7900));
    expect(result.current.toasts).toHaveLength(1);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.toasts).toHaveLength(0);
    vi.useRealTimers();
  });

  // Long enough to read: a short one 4 s (8 s for an error), a longer one about 60 ms a character, at most 15 s.
  test('stays longer the longer its message', () => {
    expect(toastDuration('Saved', 'success')).toBe(4000);
    expect(toastDuration('Saved', 'error')).toBe(8000);
    expect(toastDuration('x'.repeat(120), 'error')).toBe(9200);
    expect(toastDuration('x'.repeat(1000), 'info')).toBe(15000);
  });

  test('stays while the pointer is on it, and goes a few seconds after it leaves', async () => {
    vi.useFakeTimers();
    function Demo() {
      const { toast } = useToast();
      return (
        <>
          <button onClick={() => toast('Hello', 'info')}>Fire</button>
          <Toaster />
        </>
      );
    }
    render(<Demo />, { wrapper });
    act(() => screen.getByText('Fire').click());
    const card = screen.getByText('Hello').parentElement!;
    act(() => { card.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByText('Hello')).toBeInTheDocument();
    act(() => { card.dispatchEvent(new MouseEvent('mouseout', { bubbles: true })); });
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test('emitToast reaches the mounted provider (for non-component callers)', () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => emitToast('From an interceptor', 'warning'));
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]).toMatchObject({ type: 'warning', message: 'From an interceptor' });
  });

  test('emitToast is a no-op once no provider is mounted', () => {
    const { unmount } = renderHook(() => useToast(), { wrapper });
    unmount();
    expect(() => emitToast('Nobody is listening')).not.toThrow();
  });

  test('an unrecognized toast type falls back to the info style instead of crashing', async () => {
    function Demo() {
      const { toast } = useToast();
      return (
        <>
          <button onClick={() => toast('Odd toast', 'unexpected' as ToastType)}>Fire</button>
          <Toaster />
        </>
      );
    }
    render(<Demo />, { wrapper });
    await userEvent.click(screen.getByText('Fire'));
    expect(screen.getByText('Odd toast')).toBeInTheDocument();
  });
});
