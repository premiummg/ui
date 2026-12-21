import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiLangProvider } from '../../lib/i18n';
import { LogoCarousel } from './LogoCarousel';

const items = [
  { name: 'Hilti', href: 'https://www.hilti.ca' },
  { name: 'Tremco', logoUrl: 'https://cdn.example/tremco.png' },
];

describe('LogoCarousel', () => {
  test('renders nothing for an empty list', () => {
    const { container } = render(<LogoCarousel items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test('each partner is announced once: the copies that make the loop are hidden', () => {
    render(<LogoCarousel items={items} />);
    expect(screen.getAllByText('Hilti', { selector: 'span' }).length).toBeGreaterThan(1);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img')).toHaveAccessibleName('Tremco');
  });

  test('a card with href is a link to it, in a new tab, and says so', () => {
    render(<LogoCarousel items={items} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', 'https://www.hilti.ca');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAccessibleName('Hilti (opens in a new tab)');
  });

  test('the copies that make the loop are clickable but out of the tab order', () => {
    const { container } = render(<LogoCarousel items={items} />);
    const links = [...container.querySelectorAll('a')];
    expect(links.length).toBeGreaterThan(1);
    expect(container.querySelector('[inert]')).toBeNull();
    for (const a of links.slice(1)) {
      expect(a).toHaveAttribute('href', 'https://www.hilti.ca');
      expect(a).toHaveAttribute('tabindex', '-1');
    }
    expect(links[0]).not.toHaveAttribute('tabindex');
  });

  test('logoSize lets a logo fill more of its card', () => {
    render(<LogoCarousel items={[{ name: 'STI', logoUrl: 'https://cdn.example/sti.png', logoSize: 'large' }, items[1]]} />);
    expect(screen.getByRole('img', { name: 'STI' })).toHaveClass('max-h-20');
    expect(screen.getByRole('img', { name: 'Tremco' })).toHaveClass('max-h-14');
  });

  test('the button pauses and resumes the strip', async () => {
    const { container } = render(<LogoCarousel items={items} />);
    const strip = container.firstChild as HTMLElement;
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(strip).toHaveAttribute('data-paused');
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(strip).not.toHaveAttribute('data-paused');
  });

  test('speaks French under UiLangProvider, and labels override the built-in text', () => {
    render(
      <UiLangProvider lang="fr">
        <LogoCarousel items={items} labels={{ pause: 'Arrêter' }} />
      </UiLangProvider>,
    );
    expect(screen.getByRole('button', { name: 'Arrêter' })).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAccessibleName('Hilti (s’ouvre dans un nouvel onglet)');
  });
});
