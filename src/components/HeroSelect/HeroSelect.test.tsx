import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HeroSelect } from './HeroSelect';

const OPTIONS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];

describe('HeroSelect', () => {
  test('shows its label and the no-choice text, and is a real select named by the label', () => {
    render(<HeroSelect label="Company" value="" options={OPTIONS} allLabel="All" onChange={() => {}} />);
    expect(screen.getByText('Company')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Company' })).toHaveValue('');
    expect(screen.getAllByText('All').length).toBeGreaterThan(0);
  });

  test('shows the picked option and hands back the value chosen', () => {
    const onChange = vi.fn();
    render(<HeroSelect label="Company" value="b" options={OPTIONS} allLabel="All" onChange={onChange} />);
    expect(screen.getAllByText('Beta').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByRole('combobox', { name: 'Company' }), { target: { value: 'a' } });
    expect(onChange).toHaveBeenCalledWith('a');
    fireEvent.change(screen.getByRole('combobox', { name: 'Company' }), { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});
