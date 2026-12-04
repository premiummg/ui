import { describe, expect, test, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MultiSearchPicker } from './MultiSearchPicker';
import { DiscardChangesDialog } from '../DiscardChangesDialog';
import type { PickerGroup } from '../SearchPicker/SearchPicker';

const groups: PickerGroup[] = [
  { label: 'Premium', items: [{ id: 'fs', label: 'FireSolutions' }] },
  { label: 'Premium Quebec', items: [{ id: 'sc', label: 'Scellant' }] },
];

function Harness({ onChange }: { onChange?: (ids: string[]) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <>
      <label htmlFor="divs">Also works in</label>
      <MultiSearchPicker
        id="divs"
        groups={groups}
        value={ids}
        onChange={next => { setIds(next); onChange?.(next); }}
        placeholder="Search a division to add"
        nameOf={(item, group) => `${item.label} - ${group}`}
      />
    </>
  );
}

describe('MultiSearchPicker', () => {
  test('a visible label names the search box', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Also works in')).toHaveAttribute('role', 'combobox');
  });

  test('picks several: each is listed below and no longer offered; its button takes it off', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(screen.getByRole('option', { name: 'FireSolutions' }));
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.queryByRole('option', { name: 'FireSolutions' })).toBeNull();
    await userEvent.click(screen.getByRole('option', { name: 'Scellant' }));
    expect(onChange).toHaveBeenLastCalledWith(['fs', 'sc']);
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['FireSolutions - Premium', 'Scellant - Premium Quebec']);

    await userEvent.click(screen.getByRole('button', { name: 'Remove FireSolutions - Premium' }));
    expect(onChange).toHaveBeenLastCalledWith(['sc']);
  });
});

describe('DiscardChangesDialog', () => {
  test('asks with its default words and tells which was chosen', async () => {
    const onDiscard = vi.fn();
    const onKeepEditing = vi.fn();
    render(<DiscardChangesDialog open onDiscard={onDiscard} onKeepEditing={onKeepEditing} />);
    expect(screen.getByText('Discard unsaved changes?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onKeepEditing).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onDiscard).toHaveBeenCalled();
  });
});
