import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SignaturePad } from './SignaturePad';
import { UiLangProvider } from '../../lib/i18n';

// jsdom draws nothing: the canvas gets a context that records nothing and a fixed picture.
const ctx = { setTransform: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), clearRect: vi.fn(), drawImage: vi.fn() };

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,SIGNED');
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 300, height: 180, right: 300, bottom: 180, x: 0, y: 0, toJSON: () => ({}) });
});
afterEach(() => vi.restoreAllMocks());

describe('SignaturePad', () => {
  test('a stroke hands up the drawing, Clear hands up null', () => {
    const onChange = vi.fn();
    render(<SignaturePad onChange={onChange} />);
    const pad = screen.getByRole('img', { name: 'Sign here with your finger or the mouse' });
    expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(pad, { clientX: 40, clientY: 30, pointerId: 1 });
    fireEvent.pointerUp(pad, { clientX: 40, clientY: 30, pointerId: 1 });
    expect(ctx.stroke).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith('data:image/png;base64,SIGNED');
    expect(screen.queryByText('Sign here with your finger or the mouse')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText('Sign here with your finger or the mouse')).toBeInTheDocument();
  });

  test('a box that changes width keeps the signature and hands it up again', () => {
    let resized: (() => void) | null = null;
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { resized = cb; } observe() {} disconnect() {} });
    const onChange = vi.fn();
    render(<SignaturePad onChange={onChange} />);
    const pad = screen.getByRole('img');
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.pointerUp(pad, { clientX: 10, clientY: 10, pointerId: 1 });
    onChange.mockClear();
    vi.mocked(HTMLCanvasElement.prototype.getBoundingClientRect).mockReturnValue({ left: 0, top: 0, width: 280, height: 180, right: 280, bottom: 180, x: 0, y: 0, toJSON: () => ({}) });
    resized!();
    expect(ctx.drawImage).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith('data:image/png;base64,SIGNED');
    expect(screen.queryByText('Sign here with your finger or the mouse')).toBeNull();
    vi.unstubAllGlobals();
  });

  test('disabled, it draws nothing; in French it says so in French', () => {
    const onChange = vi.fn();
    render(<UiLangProvider lang="fr"><SignaturePad onChange={onChange} disabled /></UiLangProvider>);
    const pad = screen.getByRole('img', { name: 'Signez ici avec le doigt ou la souris' });
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.pointerUp(pad, { clientX: 10, clientY: 10, pointerId: 1 });
    expect(onChange).not.toHaveBeenCalledWith(expect.stringContaining('data:'));
    expect(screen.getByRole('button', { name: 'Effacer' })).toBeDisabled();
  });
});
