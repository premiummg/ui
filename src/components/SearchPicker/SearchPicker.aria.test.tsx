import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchPicker, PickerGroup } from './SearchPicker';
import { ItemPicker } from '../ItemPicker';

// A screen reader hears a search box that opens a list to pick from, the list it controls, and its choices as options.
const groups: PickerGroup[] = [{ label: 'Projects', items: [{ id: '1', label: 'Northgate Tower' }, { id: '2', label: 'Riverside Commons' }] }];

describe('the pickers as a screen reader hears them', () => {
  test('SearchPicker is a combobox controlling a listbox of options', async () => {
    render(<SearchPicker groups={groups} placeholder="Search projects" onChange={() => {}} />);
    const box = screen.getByRole('combobox', { name: 'Search projects' });
    expect(box).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(box);
    expect(box).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('listbox');
    expect(box).toHaveAttribute('aria-controls', list.id);
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Northgate Tower', 'Riverside Commons']);
    expect(screen.getByRole('group', { name: 'Projects' })).toBeInTheDocument();
  });

  test('ItemPicker is a combobox controlling a listbox of options', async () => {
    render(
      <ItemPicker<{ id: string; name: string }>
        items={[{ id: '1', name: 'Harbour tower' }, { id: '2', name: 'School gym' }]}
        selected={null}
        onSelect={() => {}}
        getKey={p => p.id}
        matches={(p, q) => p.name.toLowerCase().includes(q)}
        renderOption={p => <span>{p.name}</span>}
        renderSelected={p => <span>{p.name}</span>}
        searchPlaceholder="Search projects"
      />,
    );
    const box = screen.getByRole('combobox', { name: 'Search projects' });
    await userEvent.click(box);
    expect(box).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Harbour tower', 'School gym']);
  });
});
