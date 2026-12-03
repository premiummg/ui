import { useUiText } from '../../lib/i18n';
import { useState, type ReactNode } from 'react';
import { FiChevronDown, FiDownload, FiImage } from 'react-icons/fi';
import { attachmentKind, FILE_KIND_STYLE } from '../../lib/fileKind';

export { attachmentKind, type AttachmentKind } from '../../lib/fileKind';

export type AttachmentTileType = 'pdf' | 'image' | 'other';

export interface AttachmentTileProps {
  name: string;
  size: string;
  type: AttachmentTileType;
  // A real, already-resolved URL to show as the preview (an <img src>) -
  // omit it and the tile falls back to a placeholder body (a generic image
  // icon for 'image', a mock document silhouette for 'pdf'). A real PDF
  // render needs a viewer library this package deliberately doesn't bundle;
  // pass previewUrl for images, or render your own viewer as `children`
  // instead of relying on the 'pdf' placeholder.
  previewUrl?: string;
  onDownload?: () => void;
  // The download button's tooltip and accessible name - override for a
  // bilingual consumer. Defaults to the English copy.
  downloadLabel?: string;
  // The body of the 'other' type's "nothing to preview" note - same override.
  noPreviewLabel?: string;
  // Replaces the built-in preview body entirely (type is then only a hint) -
  // for a real PDF viewer, a loading block while a preview is fetched, an
  // error note when it fails. Still hides when the tile is collapsed.
  children?: ReactNode;
  // Extra controls (a delete button, say) rendered after the download button.
  actions?: ReactNode;
  // Whether the tile starts open (the default) or closed, showing only its row.
  defaultExpanded?: boolean;
  // Called with the new state each time the row is opened or closed - e.g. to fetch a preview only once it is
  // first opened.
  onExpandedChange?: (expanded: boolean) => void;
  className?: string;
}

// A collapsible row for one uploaded file - an icon and color for its kind (a zip, a PDF, a Word file, an image...),
// name/size, a download action, and (expanded, unless defaultExpanded is false) a preview body. Not a full attachment
// gallery/uploader on its own; FileDropzone + FilePill cover picking files
// before they're uploaded, this covers showing one that already has been.
const TEXT = {
  en: { download: 'Download', noPreview: 'No preview available for this file type.' },
  fr: { download: 'Télécharger', noPreview: 'Aucun aperçu disponible pour ce type de fichier.' },
};

export function AttachmentTile({
  name, size, type, previewUrl, onDownload, downloadLabel: downloadIn,
  noPreviewLabel: noPreviewIn, children, actions, defaultExpanded = true, onExpandedChange, className = '',
}: AttachmentTileProps) {
  const tx = useUiText(TEXT);
  const downloadLabel = downloadIn ?? tx.download, noPreviewLabel = noPreviewIn ?? tx.noPreview;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const kind = attachmentKind(name, type);
  const { Icon, box: iconClass } = FILE_KIND_STYLE[kind];
  function toggle() {
    const next = !expanded;
    setExpanded(next);
    onExpandedChange?.(next);
  }
  return (
    <div className={`rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-(--premium-dark-grey) overflow-hidden ${className}`}>
      <div className="flex items-center gap-2 pl-3 pr-2 py-2.5">
        <button type="button" onClick={toggle} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <FiChevronDown size={14} className={`shrink-0 text-gray-400 transition-transform ${expanded ? '' : '-rotate-90'}`} />
          <div className={`w-8 h-8 shrink-0 rounded-lg grid place-items-center ${iconClass}`} data-kind={kind}>
            <Icon size={14} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{name}</p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">{size}</p>
          </div>
        </button>
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
            title={downloadLabel}
            aria-label={downloadLabel}
            className="shrink-0 w-8 h-8 grid place-items-center rounded-lg text-gray-400 hover:text-(--premium-red) hover:bg-gray-50 dark:hover:bg-white/5 transition"
          >
            <FiDownload size={14} />
          </button>
        )}
        {actions}
      </div>
      {expanded && (
        <div className="border-t border-gray-100 dark:border-white/10">
          {children !== undefined && children}
          {children === undefined && type === 'image' && (
            previewUrl ? (
              <img src={previewUrl} alt={name} className="w-full max-h-64 object-contain bg-gray-50 dark:bg-black/30" />
            ) : (
              <div className="h-40 w-full grid place-items-center bg-gray-50 dark:bg-black/30">
                <FiImage size={26} className="text-gray-300 dark:text-gray-600" />
              </div>
            )
          )}
          {children === undefined && type === 'pdf' && (
            <div className="h-40 w-full flex items-center justify-center bg-gray-50 dark:bg-black/30 p-4">
              <div className="h-full w-28 shrink-0 rounded bg-white dark:bg-(--premium-steel-grey) shadow-sm p-2.5 space-y-1.5">
                <div className="h-1 w-3/4 rounded-full bg-gray-200 dark:bg-white/15" />
                <div className="h-1 w-full rounded-full bg-gray-200 dark:bg-white/15" />
                <div className="h-1 w-full rounded-full bg-gray-200 dark:bg-white/15" />
                <div className="h-1 w-2/3 rounded-full bg-gray-200 dark:bg-white/15" />
              </div>
            </div>
          )}
          {children === undefined && type === 'other' && (
            <p className="px-3 py-4 text-xs text-gray-400 dark:text-gray-500">{noPreviewLabel}</p>
          )}
        </div>
      )}
    </div>
  );
}
