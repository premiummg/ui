import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiLangProvider } from '../../lib/i18n';
import { QuoteCarousel } from './QuoteCarousel';
import { AutoScrollStrip } from '../AutoScrollStrip';

const items = [
  { quote: 'Great work.', name: 'Kris J.' },
  { quote: 'Smooth process.', name: 'Jaclyn M.' },
];

describe('QuoteCarousel', () => {
  test('renders nothing for an empty list', () => {
    const { container } = render(<QuoteCarousel items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test('each quote is announced once: the copies that make the loop are hidden', () => {
    render(<QuoteCarousel items={items} />);
    expect(screen.getAllByText('Great work.').length).toBeGreaterThan(1);
    expect(screen.getAllByRole('figure')).toHaveLength(2);
  });

  test('the button pauses and resumes the row', async () => {
    const { container } = render(<QuoteCarousel items={items} />);
    const row = container.firstChild as HTMLElement;
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(row).toHaveAttribute('data-paused');
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(row).not.toHaveAttribute('data-paused');
  });

  test('speaks French under UiLangProvider', () => {
    render(
      <UiLangProvider lang="fr">
        <QuoteCarousel items={items} />
      </UiLangProvider>,
    );
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });
});

describe('AutoScrollStrip', () => {
  test('repeats a short list until one run holds minItems, and tells the renderer which cards are copies', () => {
    const seen: boolean[] = [];
    render(<AutoScrollStrip items={['a', 'b']} minItems={5} renderItem={(x, hidden) => { seen.push(hidden); return <span>{x}</span>; }} />);
    // One run: 3 copies of the list (6 cards, 2 real) and the same again for the loop.
    expect(seen).toHaveLength(12);
    expect(seen.filter(h => !h)).toHaveLength(2);
  });

  test('an empty label keeps the built-in text', () => {
    render(<AutoScrollStrip items={['a']} labels={{ pause: undefined }} renderItem={x => <span>{x}</span>} />);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });
});
