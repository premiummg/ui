import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnnouncementGate, AnnouncementGateLabels, AnnouncementItem } from './AnnouncementGate';

const labels: AnnouncementGateLabels = {
  messageFrom: 'Message from',
  defaultSender: 'your administrator',
  queuePosition: (total) => `1 of ${total}`,
  replyLabel: 'Your reply',
  replyPlaceholder: 'Type your response…',
  replyRequiredError: 'Please write a reply before continuing.',
  sendError: 'Could not send your response. Try again.',
  sending: 'Sending…',
  sendReply: 'Send reply',
  gotIt: 'Got it',
  needsReplyNotice: 'This message needs a reply before you can carry on.',
  confirmReadNotice: 'Confirm you have read this to carry on.',
  waitingBehind: (n) => ` ${n} more ${n === 1 ? 'is' : 'are'} waiting behind it.`,
  groupMessage: (count) => `Group message · ${count} people`,
  noTask: 'No task',
  lunch: 'Lunch',
  dateLocale: 'en-CA',
};

function item(overrides: Partial<AnnouncementItem> = {}): AnnouncementItem {
  return {
    id: '1',
    sender_name: 'Jordan Reid',
    title: 'Please confirm',
    message: 'Did you really work these hours?',
    requires_reply: false,
    ...overrides,
  };
}

describe('AnnouncementGate', () => {
  test('renders nothing when the queue is empty', () => {
    const { container } = render(<AnnouncementGate queue={[]} onRespond={vi.fn()} labels={labels} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('renders the first item in the queue: sender, title, message', () => {
    render(<AnnouncementGate queue={[item()]} onRespond={vi.fn()} labels={labels} />);
    expect(screen.getByText('Jordan Reid')).toBeInTheDocument();
    expect(screen.getByText('Please confirm')).toBeInTheDocument();
    expect(screen.getByText('Did you really work these hours?')).toBeInTheDocument();
  });

  test('is a blocking dialog named by who it is from, and the reply field has its own label', () => {
    render(<AnnouncementGate queue={[item({ requires_reply: true })]} onRespond={vi.fn()} labels={labels} />);
    const dialog = screen.getByRole('dialog', { name: 'Message from Jordan Reid' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByLabelText(/Your reply/)).toBeInTheDocument();
  });

  test('Tab wraps around inside the dialog instead of reaching the page behind', async () => {
    render(
      <div>
        <button>page behind</button>
        <AnnouncementGate queue={[item({ requires_reply: true })]} onRespond={vi.fn()} labels={labels} />
      </div>,
    );
    const reply = screen.getByLabelText(/Your reply/);
    const send = screen.getByRole('button', { name: 'Send reply' });
    send.focus();
    await userEvent.tab();
    expect(reply).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(send).toHaveFocus();
  });

  test('a message that only asks to be acknowledged takes the focus, and keeps it from the page behind', async () => {
    const behind = vi.fn();
    render(
      <div>
        <button onClick={behind}>page behind</button>
        <AnnouncementGate queue={[item({ requires_reply: false })]} onRespond={vi.fn()} labels={labels} />
      </div>,
    );
    const gotIt = screen.getByRole('button', { name: 'Got it' });
    expect(gotIt).toHaveFocus();
    // Focus pushed onto the page behind comes straight back.
    screen.getByRole('button', { name: 'page behind' }).focus();
    expect(gotIt).toHaveFocus();
    await userEvent.tab();
    expect(gotIt).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(behind).not.toHaveBeenCalled();
  });

  test('says it is a group message and names the recipients when there are several', () => {
    render(
      <AnnouncementGate
        queue={[item({ recipients: [{ name: 'Ana Ruiz' }, { name: 'Luis Gómez' }, { name: 'Carla Díaz' }] })]}
        onRespond={vi.fn()}
        labels={labels}
      />,
    );
    expect(screen.getByText('Group message · 3 people')).toBeInTheDocument();
    // One person per line, not a comma-separated run.
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('Ana Ruiz'),
      expect.stringContaining('Luis Gómez'),
      expect.stringContaining('Carla Díaz'),
    ]);
  });

  test('shows no group notice for a single recipient or when none are given', () => {
    const { rerender } = render(
      <AnnouncementGate queue={[item({ recipients: [{ name: 'Ana Ruiz' }] })]} onRespond={vi.fn()} labels={labels} />,
    );
    expect(screen.queryByText(/Group message/)).not.toBeInTheDocument();
    rerender(<AnnouncementGate queue={[item()]} onRespond={vi.fn()} labels={labels} />);
    expect(screen.queryByText(/Group message/)).not.toBeInTheDocument();
  });

  test('falls back to labels.defaultSender when sender_name is missing', () => {
    render(<AnnouncementGate queue={[item({ sender_name: null })]} onRespond={vi.fn()} labels={labels} />);
    expect(screen.getByText('your administrator')).toBeInTheDocument();
  });

  test('a non-reply-required item shows "Got it" and calls onRespond with an empty reply', async () => {
    const onRespond = vi.fn().mockResolvedValue(undefined);
    render(<AnnouncementGate queue={[item({ requires_reply: false })]} onRespond={onRespond} labels={labels} />);
    await userEvent.click(screen.getByText('Got it'));
    expect(onRespond).toHaveBeenCalledWith('1', '');
  });

  test('a reply-required item blocks submit until something is typed', async () => {
    const onRespond = vi.fn();
    render(<AnnouncementGate queue={[item({ requires_reply: true })]} onRespond={onRespond} labels={labels} />);
    await userEvent.click(screen.getByText('Send reply'));
    expect(onRespond).not.toHaveBeenCalled();
    expect(screen.getByText('Please write a reply before continuing.')).toBeInTheDocument();
  });

  test('typing a reply and submitting calls onRespond with the trimmed text', async () => {
    const onRespond = vi.fn().mockResolvedValue(undefined);
    render(<AnnouncementGate queue={[item({ requires_reply: true })]} onRespond={onRespond} labels={labels} />);
    await userEvent.type(screen.getByPlaceholderText('Type your response…'), '  all good  ');
    await userEvent.click(screen.getByText('Send reply'));
    expect(onRespond).toHaveBeenCalledWith('1', 'all good');
  });

  test('a half typed reply does not carry over to the next message when the one on screen changes', async () => {
    const onRespond = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<AnnouncementGate queue={[item({ id: '1', requires_reply: true })]} onRespond={onRespond} labels={labels} />);
    await userEvent.type(screen.getByLabelText(/Your reply/), 'yes, I worked them');
    // Answered in another tab: the first message leaves the queue, the next one shows.
    rerender(<AnnouncementGate queue={[item({ id: '2', title: 'Another question', requires_reply: true })]} onRespond={onRespond} labels={labels} />);
    expect(screen.getByLabelText(/Your reply/)).toHaveValue('');
    await userEvent.click(screen.getByText('Send reply'));
    expect(onRespond).not.toHaveBeenCalled();
  });

  test('a rejection with a message shows that message', async () => {
    const onRespond = vi.fn().mockRejectedValue(new Error('Network down'));
    render(<AnnouncementGate queue={[item({ requires_reply: false })]} onRespond={onRespond} labels={labels} />);
    await userEvent.click(screen.getByText('Got it'));
    expect(await screen.findByText('Network down')).toBeInTheDocument();
  });

  test('a rejection with no message falls back to labels.sendError', async () => {
    const onRespond = vi.fn().mockRejectedValue(new Error());
    render(<AnnouncementGate queue={[item({ requires_reply: false })]} onRespond={onRespond} labels={labels} />);
    await userEvent.click(screen.getByText('Got it'));
    expect(await screen.findByText('Could not send your response. Try again.')).toBeInTheDocument();
  });

  test('shows the queue position and "waiting behind" count when more than one item is queued', () => {
    render(<AnnouncementGate queue={[item({ id: '1' }), item({ id: '2' })]} onRespond={vi.fn()} labels={labels} />);
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    expect(screen.getByText(/1 more is waiting behind it/)).toBeInTheDocument();
  });

  test('renders the submission-summary card only when given one', () => {
    const { rerender } = render(<AnnouncementGate queue={[item()]} onRespond={vi.fn()} labels={labels} />);
    expect(screen.queryByText('Lunch')).not.toBeInTheDocument();

    rerender(
      <AnnouncementGate
        queue={[item({
          submission_summary: {
            work_date: '2026-01-15',
            status: 'pending',
            rows: [{ project_number: '101', project_name: 'Main St', task_label: null, took_lunch: true, hours: 8 }],
          },
        })]}
        onRespond={vi.fn()}
        labels={labels}
      />,
    );
    expect(screen.getByText('Main St', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Lunch', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('No task', { exact: false })).toBeInTheDocument();
  });

  test('a piece work row shows its dollars instead of 0h, and a mixed row shows both', () => {
    render(
      <AnnouncementGate
        queue={[item({
          submission_summary: {
            work_date: '2026-01-15',
            status: 'pending',
            rows: [
              { project_number: '101', project_name: 'Main St', task_label: 'Hanging', hours: 6 },
              { project_number: '102', project_name: 'Oak Ave', task_label: 'Taping', hours: 0, amount: 250 },
              { project_number: '103', project_name: 'Elm Rd', task_label: 'Mixed', hours: 4, amount: 80.5 },
            ],
          },
        })]}
        onRespond={vi.fn()}
        labels={{ ...labels, dateLocale: 'en-CA' }}
      />,
    );
    expect(screen.getByText('6h')).toBeInTheDocument();
    expect(screen.getByText('$250.00')).toBeInTheDocument();
    expect(screen.getByText('4h · $80.50')).toBeInTheDocument();
    expect(screen.queryByText('0h')).not.toBeInTheDocument();
  });

  test('the amount follows the card locale', () => {
    render(
      <AnnouncementGate
        queue={[item({
          submission_summary: {
            work_date: '2026-01-15',
            status: 'pending',
            rows: [{ project_number: '102', project_name: 'Oak Ave', hours: 0, amount: 1250 }],
          },
        })]}
        onRespond={vi.fn()}
        labels={{ ...labels, dateLocale: 'fr-CA' }}
      />,
    );
    expect(screen.getByText(/1\s250,00\s\$/)).toBeInTheDocument();
  });
});
