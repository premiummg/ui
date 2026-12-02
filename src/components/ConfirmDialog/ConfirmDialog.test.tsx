import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FiTrash2 } from 'react-icons/fi';
import { ConfirmDialog } from './ConfirmDialog';

const baseProps = {
  icon: FiTrash2,
  title: 'Delete this item?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
};

describe('ConfirmDialog', () => {
  test('renders nothing when closed', () => {
    render(<ConfirmDialog {...baseProps} open={false} onClose={() => {}} />);
    expect(screen.queryByText('Delete this item?')).not.toBeInTheDocument();
  });

  test('shows title, message, and both buttons when open', () => {
    render(<ConfirmDialog {...baseProps} open onClose={() => {}} />);
    expect(screen.getByText('Delete this item?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
    expect(screen.getByText('Delete')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  test('clicking confirm calls onConfirm, not onClose', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog {...baseProps} open onClose={onClose} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByText('Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('clicking confirm falls back to onClose when onConfirm is omitted', async () => {
    const onClose = vi.fn();
    render(<ConfirmDialog {...baseProps} open onClose={onClose} />);
    await userEvent.click(screen.getByText('Delete'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('clicking cancel calls onClose', async () => {
    const onClose = vi.fn();
    render(<ConfirmDialog {...baseProps} open onClose={onClose} />);
    await userEvent.click(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('actions replace the default confirm/cancel pair', async () => {
    const saveDraft = vi.fn();
    const discard = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        {...baseProps}
        open
        onClose={onClose}
        actions={[
          { label: 'Save draft', onClick: saveDraft, variant: 'primary' },
          { label: 'Discard', onClick: discard, variant: 'danger' },
        ]}
      />,
    );
    expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    expect(screen.queryByText('Cancel')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Save draft'));
    expect(saveDraft).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByText('Discard'));
    expect(discard).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('renders without an icon tile when icon is omitted', () => {
    const { title, message, confirmLabel } = baseProps;
    const { container } = render(
      <ConfirmDialog open onClose={() => {}} title={title} message={message} confirmLabel={confirmLabel} />,
    );
    expect(screen.getByText('Delete this item?')).toBeInTheDocument();
    // The only icon left is the X's, inside its button.
    expect([...container.querySelectorAll('svg')].filter(svg => !svg.closest('button'))).toHaveLength(0);
  });

  test('confirmDisabled disables both the confirm and cancel buttons', () => {
    render(<ConfirmDialog {...baseProps} open onClose={() => {}} confirmDisabled />);
    expect(screen.getByText('Delete').closest('button')).toBeDisabled();
    expect(screen.getByText('Cancel').closest('button')).toBeDisabled();
  });

  test('confirmBlocked disables only the confirm button: Cancel, the X and Escape still close it', async () => {
    const onClose = vi.fn();
    render(<ConfirmDialog {...baseProps} open onClose={onClose} confirmBlocked />);
    expect(screen.getByText('Delete').closest('button')).toBeDisabled();
    const cancel = screen.getByText('Cancel').closest('button')!;
    expect(cancel).toBeEnabled();
    await userEvent.click(cancel);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test('children render between the message and the buttons and message accepts markup', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog {...baseProps} open onClose={() => {}} onConfirm={onConfirm} message={<strong>Rich message</strong>}>
        <label>
          Reason
          <input />
        </label>
      </ConfirmDialog>,
    );
    expect(screen.getByText('Rich message')).toBeInTheDocument();
    const field = screen.getByLabelText('Reason');
    await userEvent.type(field, 'because');
    expect(field).toHaveValue('because');
    await userEvent.click(screen.getByText('Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
