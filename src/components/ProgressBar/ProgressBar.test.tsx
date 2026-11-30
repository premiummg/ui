import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProgressBar, ShareBar } from './ProgressBar';
import { Panel } from '../Panel';
import { Breadcrumbs } from '../Breadcrumbs';
import { formatFileSize } from '../../lib/fileSize';

afterEach(() => cleanup());

describe('ProgressBar and ShareBar', () => {
  test('with a label the bar says what it measures and how full it is, held between 0 and 100', () => {
    render(<ProgressBar ratio={1.4} label="Recovered of the cost" />);
    const bar = screen.getByRole('progressbar', { name: 'Recovered of the cost' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
  });

  test('without a label it is decoration', () => {
    const { container } = render(<ProgressBar ratio={0.5} />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  test('a share bar gives each part its share of the width, and an empty one is a plain track', () => {
    const { container, rerender } = render(<ShareBar parts={[{ value: 3, tone: 'approved' }, { value: 1, tone: 'pending' }]} label="3 approved, 1 waiting" />);
    const parts = screen.getByRole('img', { name: '3 approved, 1 waiting' }).children;
    expect((parts[0] as HTMLElement).style.width).toBe('75%');
    rerender(<ShareBar parts={[{ value: 0 }]} />);
    expect(container.querySelector('[role="img"]')).toBeNull();
  });
});

describe('Panel', () => {
  test('a card with its heading and the control beside it', () => {
    render(<Panel title="Rates" id="rates" aside={<button type="button">Add</button>}><p>body</p></Panel>);
    expect(screen.getByRole('heading', { name: 'Rates' })).toHaveAttribute('id', 'rates');
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
  });
});

describe('Breadcrumbs', () => {
  test('each step back is a button; where one is is not', async () => {
    const top = vi.fn();
    render(<Breadcrumbs ariaLabel="Attachments" items={[{ label: 'Attachments', onClick: top }, { label: 'Plans', onClick: vi.fn() }]} />);
    const nav = screen.getByRole('navigation', { name: 'Attachments' });
    await userEvent.click(screen.getByRole('button', { name: 'Attachments' }));
    expect(top).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Plans' })).toBeNull();
    expect(nav).toHaveTextContent('Plans');
  });
});

describe('formatFileSize', () => {
  test('bytes, KB and MB in English; o, Ko and Mo with a comma in French; a dash for nothing known', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
    expect(formatFileSize(1536, 'fr')).toBe('1,5 Ko');
    expect(formatFileSize(null)).toBe('-');
  });
});
