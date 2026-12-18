import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RateHistoryList } from './RateHistoryList';
import { MoneyInput } from './MoneyInput';
import { UiLangProvider } from '../../lib/i18n';

const base = { title: 'Hourly rate history', emptyText: 'No hourly rate yet', onRemove: () => {} };

describe('RateHistoryList', () => {
  test('lists each rate with its start and removes one', () => {
    const onRemove = vi.fn();
    const rates = [{ id: 1, rate: 25, effective_from: '1900-01-01' }, { id: 2, rate: '27.5', effective_from: '2026-03-01' }];
    render(<RateHistoryList {...base} rates={rates} onRemove={onRemove} />);
    expect(screen.getByText('$25.00')).toBeInTheDocument();
    expect(screen.getByText('· since the beginning')).toBeInTheDocument();
    expect(screen.getByText('$27.50')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove this rate' })[1]);
    expect(onRemove).toHaveBeenCalledWith(rates[1]);
  });

  test('with onEdit, a pencil hands a rate back and the one being changed is marked', () => {
    const onEdit = vi.fn();
    const rates = [{ id: 1, rate: 25, effective_from: '2026-01-01' }, { id: 2, rate: 30, effective_from: '2026-03-01' }];
    const { rerender } = render(<RateHistoryList {...base} rates={rates} />);
    expect(screen.queryByRole('button', { name: 'Change this rate' })).toBeNull();
    rerender(<RateHistoryList {...base} rates={rates} onEdit={onEdit} editingId={2} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Change this rate' })[1]);
    expect(onEdit).toHaveBeenCalledWith(rates[1]);
    expect(screen.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'true');
    expect(screen.getAllByRole('listitem')[0]).not.toHaveAttribute('aria-current');
  });

  test('writes each start date as people read it in their language', () => {
    const rates = [{ id: 2, rate: 28, effective_from: '2026-10-05' }];
    const { unmount } = render(<RateHistoryList {...base} rates={rates} />);
    expect(screen.getByText('· Oct 5, 2026')).toBeInTheDocument();
    unmount();
    render(<UiLangProvider lang="fr"><RateHistoryList {...base} rates={rates} /></UiLangProvider>);
    expect(screen.getByText('· 5 oct. 2026')).toBeInTheDocument();
  });

  test('the sole rate since the beginning is kept unless asked otherwise', () => {
    const rates = [{ id: 1, rate: 25, effective_from: '1900-01-01' }];
    const { rerender } = render(<RateHistoryList {...base} rates={rates} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<RateHistoryList {...base} rates={rates} keepSoleBeginning={false} />);
    expect(screen.getByRole('button', { name: 'Remove this rate' })).toBeInTheDocument();
  });

  test('says when it is loading, failed or empty', () => {
    const { rerender } = render(<RateHistoryList {...base} rates={[]} loading />);
    expect(screen.getByText('Loading the rates…')).toBeInTheDocument();
    rerender(<RateHistoryList {...base} rates={[]} failed />);
    expect(screen.getByText(/Could not load the rates/)).toBeInTheDocument();
    rerender(<RateHistoryList {...base} rates={[]} />);
    expect(screen.getByText('No hourly rate yet')).toBeInTheDocument();
  });
});

describe('MoneyInput', () => {
  test('is a two-decimal number field with a dollar sign', () => {
    render(<MoneyInput aria-label="Rate" />);
    const input = screen.getByLabelText('Rate');
    expect(input).toHaveAttribute('type', 'number');
    expect(input).toHaveAttribute('step', '0.01');
    expect(screen.getByText('$')).toBeInTheDocument();
  });
});
