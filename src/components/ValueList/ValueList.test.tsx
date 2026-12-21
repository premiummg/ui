import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ValueList } from './ValueList';

const items = [
  { name: 'Respect', body: 'Treat everyone with dignity.', icon: <svg data-testid="icon-respect" /> },
  { name: 'Protect', body: 'Keep every person safe, on site and off site.' },
];

describe('ValueList', () => {
  test('renders nothing for an empty list', () => {
    const { container } = render(<ValueList items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test('an ordered list with one row per value: its name and what it means', () => {
    render(<ValueList items={items} />);
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText('Protect')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Keep every person safe, on site and off site.')).toBeInTheDocument();
    expect(screen.getByRole('list').tagName).toBe('OL');
  });

  test('the icon and the number are decoration, hidden from screen readers', () => {
    render(<ValueList items={items} />);
    expect(screen.getByTestId('icon-respect').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByText('02')).toHaveAttribute('aria-hidden', 'true');
  });

  test('numbered={false} leaves the numbers out', () => {
    render(<ValueList items={items} numbered={false} />);
    expect(screen.queryByText('01')).not.toBeInTheDocument();
  });
});
