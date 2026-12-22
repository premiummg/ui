import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { CountUp, parseFigure } from './CountUp';
import { StatBand } from '../StatBand';

describe('parseFigure', () => {
  test('splits the number from what is around it', () => {
    expect(parseFigure('75+')).toEqual({ prefix: '', target: 75, decimals: 0, grouped: false, suffix: '+' });
    expect(parseFigure('$1,200.5k')).toEqual({ prefix: '$', target: 1200.5, decimals: 1, grouped: true, suffix: 'k' });
  });
  test('nothing to count: no digits, or zero', () => {
    expect(parseFigure('[000]+')).toBeNull();
    expect(parseFigure('n/a')).toBeNull();
  });
});

describe('CountUp', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('without an IntersectionObserver the final figure simply shows', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<CountUp value="700+" />);
    expect(screen.getByText('700+')).toBeInTheDocument();
  });

  test('waits at zero until in view, screen readers get the final figure throughout', () => {
    let fire: (hit: boolean) => void = () => {};
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: (e: { isIntersecting: boolean }[]) => void) { fire = hit => cb([{ isIntersecting: hit }]); }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<CountUp value="200+" />);
    expect(container.textContent).toContain('0+');
    expect(screen.getByText('200+', { selector: '.sr-only' })).toBeInTheDocument();
    act(() => fire(false));
    expect(container.querySelector('[aria-hidden="true"]:not(.invisible)')?.textContent).toBe('0+');
  });

  test('StatBand counts up only when asked', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<StatBand countUp items={[{ value: '11', label: 'Years' }]} />);
    expect(screen.getByText('11')).toBeInTheDocument();
  });
});
