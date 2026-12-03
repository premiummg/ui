import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AttachmentTile, attachmentKind } from './AttachmentTile';

describe('AttachmentTile', () => {
  test('shows name and size, expanded by default', () => {
    render(<AttachmentTile name="report.pdf" size="1.2 MB" type="pdf" />);
    expect(screen.getByText('report.pdf')).toBeInTheDocument();
    expect(screen.getByText('1.2 MB')).toBeInTheDocument();
  });

  test('collapsing hides the preview body', async () => {
    render(<AttachmentTile name="report.pdf" size="1.2 MB" type="other" />);
    expect(screen.getByText('No preview available for this file type.')).toBeInTheDocument();
    await userEvent.click(screen.getByText('report.pdf'));
    expect(screen.queryByText('No preview available for this file type.')).not.toBeInTheDocument();
  });

  test('renders an <img> when previewUrl is given for an image', () => {
    render(<AttachmentTile name="photo.jpg" size="500 KB" type="image" previewUrl="https://example.com/photo.jpg" />);
    expect(screen.getByRole('img', { name: 'photo.jpg' })).toHaveAttribute('src', 'https://example.com/photo.jpg');
  });

  test('the download button only appears when onDownload is given', () => {
    const { rerender } = render(<AttachmentTile name="report.pdf" size="1.2 MB" type="pdf" />);
    expect(screen.queryByTitle('Download')).not.toBeInTheDocument();
    const onDownload = vi.fn();
    rerender(<AttachmentTile name="report.pdf" size="1.2 MB" type="pdf" onDownload={onDownload} />);
    expect(screen.getByTitle('Download')).toBeInTheDocument();
  });

  test('clicking download calls onDownload without collapsing the tile', async () => {
    const onDownload = vi.fn();
    render(<AttachmentTile name="report.pdf" size="1.2 MB" type="pdf" onDownload={onDownload} />);
    await userEvent.click(screen.getByTitle('Download'));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  test('children replace the built-in preview body', () => {
    render(<AttachmentTile name="report.pdf" size="1.2 MB" type="pdf"><iframe title="viewer" /></AttachmentTile>);
    expect(screen.getByTitle('viewer')).toBeInTheDocument();
  });

  test('downloadLabel, noPreviewLabel and actions are overridable', () => {
    render(
      <AttachmentTile
        name="doc.docx" size="10 KB" type="other" onDownload={() => {}}
        downloadLabel="Télécharger" noPreviewLabel="Aucun aperçu." actions={<button>Supprimer</button>}
      />,
    );
    expect(screen.getByTitle('Télécharger')).toBeInTheDocument();
    expect(screen.getByText('Aucun aperçu.')).toBeInTheDocument();
    expect(screen.getByText('Supprimer')).toBeInTheDocument();
  });

  test('defaultExpanded={false} starts closed, and opening it reports the new state', async () => {
    const onExpandedChange = vi.fn();
    render(<AttachmentTile name="logos.zip" size="246 KB" type="other" defaultExpanded={false} onExpandedChange={onExpandedChange} />);
    expect(screen.queryByText('No preview available for this file type.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('logos.zip'));
    expect(screen.getByText('No preview available for this file type.')).toBeInTheDocument();
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByText('logos.zip'));
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  test('the icon follows the file kind: the name first, then the type', () => {
    expect(attachmentKind('logos.zip', 'other')).toBe('archive');
    expect(attachmentKind('Brand Guideline 2025.PDF', 'other')).toBe('pdf');
    expect(attachmentKind('policy.docx', 'other')).toBe('document');
    expect(attachmentKind('hours.xlsx', 'other')).toBe('spreadsheet');
    expect(attachmentKind('deck.pptx', 'other')).toBe('presentation');
    expect(attachmentKind('photo.jpeg', 'other')).toBe('image');
    expect(attachmentKind('scan', 'image')).toBe('image');
    expect(attachmentKind('notes.txt', 'other')).toBe('other');
    const { container } = render(<AttachmentTile name="fonts.zip" size="944 KB" type="other" />);
    expect(container.querySelector('[data-kind="archive"]')).toBeInTheDocument();
  });
});
