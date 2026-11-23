import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DayNav } from './DayNav';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 23, 10, 0, 0)); // Mon Nov 23, 2026
});
afterEach(() => vi.useRealTimers());

describe('DayNav', () => {
  test('starts on today; the arrows step one day, and tomorrow cannot be reached', () => {
    const onChange = vi.fn();
    const { rerender } = render(<DayNav value={null} onChange={onChange} />);
    expect(screen.getByText('Mon, Nov 23, 2026')).toBeInTheDocument();
    const [prev, , next] = screen.getAllByRole('button');
    expect(next).toBeDisabled();
    fireEvent.click(prev);
    expect(onChange).toHaveBeenLastCalledWith('2026-11-22');
    rerender(<DayNav value="2026-11-22" onChange={onChange} />);
    fireEvent.click(screen.getAllByRole('button')[2]);
    // Back to today is null, like WeekNav's current week.
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('the calendar picks any past day, empty ones included, but no future day', () => {
    const onChange = vi.fn();
    render(<DayNav value="2026-11-21" days={['2026-11-21']} onChange={onChange} />);
    fireEvent.click(screen.getByText('Sat, Nov 21, 2026'));
    expect(screen.getByRole('button', { name: 'November 24th, 2026' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'November 16th, 2026' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-11-16');
  });

  test('Today goes back to the current day', () => {
    const onChange = vi.fn();
    render(<DayNav value="2026-11-20" onChange={onChange} />);
    fireEvent.click(screen.getByText('Fri, Nov 20, 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
