import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { TeamGrid, TeamMemberCard } from './TeamGrid';

const groups = [
  { title: 'CEO', people: [{ name: 'Denis Collin', role: 'Founder | CEO', photoUrl: 'https://cdn.example/denis.jpg' }] },
  {
    title: 'Finance and Strategy',
    people: [
      { name: 'Audrée McClure', role: 'Chief Financial Officer' },
      { name: 'Ron Sta Ana', role: 'Chief Strategy Officer' },
    ],
  },
  { title: 'Empty', people: [] },
];

describe('TeamGrid', () => {
  test('renders nothing when no group has anyone', () => {
    const { container } = render(<TeamGrid groups={[{ title: 'Empty', people: [] }]} />);
    expect(container.firstChild).toBeNull();
  });

  test('each group is a titled list of its people, and an empty group is left out', () => {
    render(<TeamGrid groups={groups} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual(['CEO', 'Finance and Strategy']);
    const lists = screen.getAllByRole('list');
    expect(lists).toHaveLength(2);
    expect(within(lists[1]).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Chief Strategy Officer')).toBeInTheDocument();
  });

  test('headingLevel sets the level of the group titles', () => {
    render(<TeamGrid groups={groups} headingLevel={4} />);
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(2);
  });
});

describe('TeamMemberCard', () => {
  test('a photo is shown as decoration: the name beside it already says who it is', () => {
    const { container } = render(<TeamMemberCard name="Denis Collin" role="Founder | CEO" photoUrl="https://cdn.example/denis.jpg" />);
    const img = container.querySelector('img')!;
    expect(img).toHaveAttribute('src', 'https://cdn.example/denis.jpg');
    expect(img).toHaveAttribute('alt', '');
    expect(screen.getByText('Denis Collin')).toBeInTheDocument();
  });

  test('without a photo it shows the initials, hidden from screen readers', () => {
    const { container } = render(<TeamMemberCard name="Ken Keough" role="Chief Estimator" />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('KK')).toHaveAttribute('aria-hidden', 'true');
  });
});
