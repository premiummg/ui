import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { FiChevronLeft, FiChevronRight, FiDownload, FiEdit2, FiEye, FiFolder, FiFolderPlus, FiMove, FiTrash2, FiUpload } from 'react-icons/fi';
import type { IconType } from 'react-icons';
import { useUiLang, useUiText } from '../../lib/i18n';
import { downloadBlob } from '../../lib/download';
import { attachmentKind, FILE_KIND_STYLE } from '../../lib/fileKind';
import { readDropped, pickedFolder, type Dropped } from '../../lib/droppedFiles';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { Card } from '../Card';
import { ConfirmDialog } from '../ConfirmDialog';
import { FieldError } from '../FieldError';
import { FileDropzone } from '../FileDropzone';
import { FormActions } from '../FormActions';
import { FormLabel } from '../FormLabel';
import { IconButton } from '../IconButton';
import { Input } from '../Input';
import { Modal } from '../Modal';
import { ScrollableTable } from '../ScrollableTable';
import { StatusBadge } from '../StatusBadge';
import { TablePlaceholderRow } from '../TablePlaceholderRow';
import { useToast } from '../Toaster';
import { Breadcrumbs } from '../Breadcrumbs';
import { formatFileSize } from '../../lib/fileSize';

// A browser of folders and files: folders inside folders with the path back to the top, files dropped (folders too) or
// picked from the computer, images and PDFs shown in place, rename, move, delete and a ZIP of a folder or of everything.
// It holds no data of its own: the app hands it the folder on screen and does every call through the functions below,
// so the same screen works over any storage (a project's attachments, say).

export interface FileBrowserFolder {
  id: string;
  name: string;
  // How many files and folders it holds.
  count: number;
  // A folder gathered from elsewhere: it is marked, and nothing is dropped into it.
  readOnly?: boolean;
  canEdit: boolean;
  createdByName?: string | null;
}

export interface FileBrowserFile {
  id: string;
  name: string;
  size: number | null;
  createdAt?: string | null;
  addedByName?: string | null;
  canEdit: boolean;
  // An image or a PDF, shown in place instead of downloaded.
  previewable: boolean;
}

export interface FileBrowserListing {
  // null: the top level.
  folderId: string | null;
  // A folder gathered from elsewhere: shown, never changed.
  readOnly: boolean;
  canUpload: boolean;
  // From the top level down to this folder (the top level itself not included).
  crumbs: { id: string; name: string }[];
  folders: FileBrowserFolder[];
  files: FileBrowserFile[];
}

export type FileBrowserTarget = { kind: 'file'; item: FileBrowserFile } | { kind: 'folder'; item: FileBrowserFolder };

export interface FileBrowserUploadBatch {
  files: File[];
  // With a dropped folder: the place of each file inside it ("Plans/Electrical/plan.pdf"), and its empty folders.
  paths?: string[];
  emptyFolders?: string[];
  folderId: string | null;
}

export interface FileBrowserLabels {
  title: string;
  root: string;
  newFolder: string;
  upload: string;
  uploading: string;
  uploadFolder: string;
  downloadAll: string;
  downloadFolder: string;
  dropLabel: string;
  dropHint: (mb: number) => string;
  dropInto: (name: string) => string;
  colName: string;
  colSize: string;
  colBy: string;
  colDate: string;
  items: (n: number) => string;
  readOnly: string;
  readOnlyBadge: string;
  empty: string;
  loading: string;
  loadFailed: string;
  open: (name: string) => string;
  rename: string;
  moveTo: string;
  download: string;
  preview: string;
  previousImage: string;
  nextImage: string;
  imageOf: (n: number, total: number) => string;
  delete: string;
  cancel: string;
  save: string;
  close: string;
  create: string;
  folderNameLabel: string;
  fileNameLabel: string;
  newFolderTitle: string;
  renameTitle: (name: string) => string;
  moveTitle: (name: string) => string;
  moveHere: string;
  rootFolder: string;
  deleteFileTitle: (name: string) => string;
  deleteFileMessage: string;
  deleteFolderTitle: (name: string) => string;
  deleteFolderMessage: (files: number, folders: number) => string;
  deleteFolderNotAllowed: string;
  uploaded: (n: number) => string;
  partlyUploaded: (sent: number, total: number, why: string) => string;
  foldersMade: (n: number) => string;
  tooBig: (names: string, mb: number) => string;
  waitUpload: string;
  waitFolder: string;
  saved: string;
  deleted: string;
  failed: string;
  preparingZip: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const TEXT: { en: FileBrowserLabels; fr: FileBrowserLabels } = {
  en: {
    title: 'Attachments',
    root: 'Attachments',
    newFolder: 'New folder',
    upload: 'Upload files',
    uploading: 'Uploading…',
    uploadFolder: 'Upload folder',
    downloadAll: 'Download all',
    downloadFolder: 'Download folder',
    dropLabel: 'Drag files or folders here, or click to pick files',
    dropHint: mb => `Any document, plan or photo, up to ${mb} MB each.`,
    dropInto: name => `Drop to upload to ${name}`,
    colName: 'Name',
    colSize: 'Size',
    colBy: 'Added by',
    colDate: 'Date',
    items: n => plural(n, 'item', 'items'),
    readOnly: 'Read only: these are changed where they come from.',
    readOnlyBadge: 'Automatic',
    empty: 'Nothing here yet.',
    loading: 'Loading…',
    loadFailed: 'Could not load the files.',
    open: name => `Open ${name}`,
    rename: 'Rename',
    moveTo: 'Move to…',
    download: 'Download',
    preview: 'Preview',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    imageOf: (n, total) => `${n} of ${total}`,
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    create: 'Create',
    folderNameLabel: 'Folder name',
    fileNameLabel: 'File name',
    newFolderTitle: 'New folder',
    renameTitle: name => `Rename ${name}`,
    moveTitle: name => `Move ${name}`,
    moveHere: 'Move here',
    rootFolder: 'Top level',
    deleteFileTitle: name => `Delete ${name}?`,
    deleteFileMessage: 'The file is deleted for good.',
    deleteFolderTitle: name => `Delete ${name}?`,
    deleteFolderMessage: (files, folders) =>
      files || folders ? `It takes ${plural(files, 'file', 'files')} and ${plural(folders, 'folder', 'folders')} with it, for good.` : 'The folder is empty.',
    deleteFolderNotAllowed: 'This folder has files or folders of other people: only an admin or manager can delete it.',
    uploaded: n => `${plural(n, 'file', 'files')} uploaded`,
    partlyUploaded: (sent, total, why) => `${sent} of ${total} files uploaded. The rest did not go up: ${why}`,
    foldersMade: n => `${plural(n, 'folder', 'folders')} made`,
    tooBig: (names, mb) => `Not uploaded, over ${mb} MB: ${names}`,
    waitUpload: 'Wait for the upload in progress to finish.',
    waitFolder: 'Wait for the folder to open, then drop the files again.',
    saved: 'Saved',
    deleted: 'Deleted',
    failed: 'That did not work. Try again.',
    preparingZip: 'Preparing the ZIP…',
  },
  fr: {
    title: 'Pièces jointes',
    root: 'Pièces jointes',
    newFolder: 'Nouveau dossier',
    upload: 'Téléverser des fichiers',
    uploading: 'Téléversement…',
    uploadFolder: 'Téléverser un dossier',
    downloadAll: 'Tout télécharger',
    downloadFolder: 'Télécharger le dossier',
    dropLabel: 'Glissez des fichiers ou des dossiers ici, ou cliquez pour choisir des fichiers',
    dropHint: mb => `Tout document, plan ou photo, jusqu'à ${mb} Mo chacun.`,
    dropInto: name => `Déposez pour téléverser dans ${name}`,
    colName: 'Nom',
    colSize: 'Taille',
    colBy: 'Ajouté par',
    colDate: 'Date',
    items: n => plural(n, 'élément', 'éléments'),
    readOnly: "Lecture seule : ils se modifient là d'où ils viennent.",
    readOnlyBadge: 'Automatique',
    empty: "Rien ici pour l'instant.",
    loading: 'Chargement…',
    loadFailed: 'Impossible de charger les fichiers.',
    open: name => `Ouvrir ${name}`,
    rename: 'Renommer',
    moveTo: 'Déplacer vers…',
    download: 'Télécharger',
    preview: 'Aperçu',
    previousImage: 'Image précédente',
    nextImage: 'Image suivante',
    imageOf: (n, total) => `${n} sur ${total}`,
    delete: 'Supprimer',
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
    create: 'Créer',
    folderNameLabel: 'Nom du dossier',
    fileNameLabel: 'Nom du fichier',
    newFolderTitle: 'Nouveau dossier',
    renameTitle: name => `Renommer ${name}`,
    moveTitle: name => `Déplacer ${name}`,
    moveHere: 'Déplacer ici',
    rootFolder: 'Premier niveau',
    deleteFileTitle: name => `Supprimer ${name}?`,
    deleteFileMessage: 'Le fichier est supprimé définitivement.',
    deleteFolderTitle: name => `Supprimer ${name}?`,
    deleteFolderMessage: (files, folders) =>
      files || folders ? `Il emporte ${plural(files, 'fichier', 'fichiers')} et ${plural(folders, 'dossier', 'dossiers')}, définitivement.` : 'Le dossier est vide.',
    deleteFolderNotAllowed: "Ce dossier contient des fichiers ou dossiers d'autres personnes : seul un administrateur ou un gestionnaire peut le supprimer.",
    uploaded: n => `${plural(n, 'fichier', 'fichiers')} téléversé${n === 1 ? '' : 's'}`,
    partlyUploaded: (sent, total, why) => `${sent} fichiers sur ${total} téléversés. Le reste n'a pas été téléversé : ${why}`,
    foldersMade: n => `${plural(n, 'dossier', 'dossiers')} créé${n === 1 ? '' : 's'}`,
    tooBig: (names, mb) => `Non téléversés, plus de ${mb} Mo : ${names}`,
    waitUpload: 'Attendez la fin du téléversement en cours.',
    waitFolder: 'Attendez que le dossier s\'ouvre, puis déposez les fichiers de nouveau.',
    saved: 'Enregistré',
    deleted: 'Supprimé',
    failed: "Ça n'a pas fonctionné. Réessayez.",
    preparingZip: 'Préparation du ZIP…',
  },
};

export interface FileBrowserProps {
  listing: FileBrowserListing | null;
  loading: boolean;
  failed: boolean;
  onOpenFolder: (folderId: string | null) => void;
  // Called after anything changed (an upload, a new folder, a rename, a move, a delete): the app reads the folder again.
  onChanged: () => void | Promise<void>;
  onUploadBatch: (batch: FileBrowserUploadBatch) => Promise<{ files: number; folders?: number }>;
  // The bytes of a file: inline for a preview (an image or a PDF), else for a download.
  getFile: (file: FileBrowserFile, inline: boolean) => Promise<Blob>;
  // A folder (or everything, with null) as a ZIP, and the name to save it under.
  getZip: (folderId: string | null, name: string) => Promise<{ blob: Blob; fileName: string }>;
  createFolder: (name: string, parentId: string | null) => Promise<unknown>;
  rename: (target: FileBrowserTarget, name: string) => Promise<unknown>;
  move: (target: FileBrowserTarget, folderId: string | null) => Promise<unknown>;
  // The folders that can be moved into (the ones made here), as a flat list with their parent.
  loadFolderTree: () => Promise<{ id: string; parentId: string | null; name: string }[]>;
  // What deleting a folder takes with it, and whether the person may.
  folderSummary: (folderId: string) => Promise<{ files: number; folders: number; canDelete: boolean }>;
  remove: (target: FileBrowserTarget) => Promise<unknown>;
  // The text of a failed call. Defaults to the `error` an API answered, else the generic one.
  errorMessage?: (err: unknown, fallback: string) => string;
  maxFileMB?: number;
  // Files and megabytes a single upload call takes: a bigger one goes up in several.
  batchFiles?: number;
  batchMB?: number;
  labels?: Partial<FileBrowserLabels>;
  id?: string;
  className?: string;
}

function defaultError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: unknown } }; message?: unknown };
  const fromApi = e?.response?.data?.error;
  if (typeof fromApi === 'string' && fromApi) return fromApi;
  return fallback;
}

const isPdf = (f: { name: string }) => f.name.toLowerCase().endsWith('.pdf');

function batchesOf<T extends { file: File }>(files: T[], maxFiles: number, maxBytes: number): T[][] {
  const out: T[][] = [];
  let current: T[] = [];
  let bytes = 0;
  for (const f of files) {
    if (current.length && (current.length >= maxFiles || bytes + f.file.size > maxBytes)) { out.push(current); current = []; bytes = 0; }
    current.push(f);
    bytes += f.file.size;
  }
  if (current.length) out.push(current);
  return out;
}

// One action of a row: an icon button with its name, like the edit and delete of every other table.
type RowAction = { icon: IconType; label: string; onClick: () => void; danger?: boolean };

function RowActions({ actions }: { actions: RowAction[] }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {actions.map(a => (
        <IconButton key={a.label} tone={a.danger ? 'danger' : 'neutral'} onClick={a.onClick} aria-label={a.label}>
          <a.icon size={14} />
        </IconButton>
      ))}
    </div>
  );
}

export function FileBrowser({
  listing, loading, failed, onOpenFolder, onChanged, onUploadBatch, getFile, getZip, createFolder, rename, move,
  loadFolderTree, folderSummary, remove, errorMessage = defaultError, maxFileMB = 50, batchFiles = 20, batchMB = 100,
  labels, id, className = '',
}: FileBrowserProps) {
  const t = { ...useUiText(TEXT), ...labels };
  const lang = useUiLang();
  const { toast } = useToast();
  const folder = listing?.folderId ?? null;
  const [uploading, setUploading] = useState(false);
  // Read by the drop handler, which may run before a render shows the state.
  const uploadingRef = useRef(false);
  const [zipping, setZipping] = useState(false);
  const [naming, setNaming] = useState<{ mode: 'new' } | { mode: 'rename'; target: FileBrowserTarget } | null>(null);
  const [moving, setMoving] = useState<FileBrowserTarget | null>(null);
  const [deleting, setDeleting] = useState<{ target: FileBrowserTarget; files: number; folders: number; allowed: boolean } | null>(null);
  const [previewing, setPreviewing] = useState<{ file: FileBrowserFile; url: string; type: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const folderPicker = useRef<HTMLInputElement>(null);

  // The object URL of a preview is released when it closes.
  useEffect(() => () => { if (previewing) URL.revokeObjectURL(previewing.url); }, [previewing]);

  const canUpload = !!listing?.canUpload;
  const maxBytes = maxFileMB * 1024 * 1024;
  const crumbs = listing?.crumbs ?? [];
  const current = crumbs[crumbs.length - 1];
  const rows = listing ? listing.folders.length + listing.files.length : 0;
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }), [lang]);
  const dayOf = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return dateFormat.format(new Date(y, m - 1, d)); };

  // Files (and dropped folders) go to the folder on screen, or to the folder row they were dropped on. A file over the
  // limit is left out and named; the rest go up in batches. One upload at a time.
  async function upload(what: File[] | Dropped, into: string | null = folder) {
    if (uploadingRef.current) { toast(t.waitUpload, 'info'); return; }
    const dropped: Dropped = Array.isArray(what) ? { files: what.map(file => ({ file, path: file.name })), emptyFolders: [] } : what;
    const tooBig = dropped.files.filter(f => f.file.size > maxBytes);
    const files = dropped.files.filter(f => f.file.size <= maxBytes);
    if (tooBig.length) toast(t.tooBig(tooBig.map(f => f.file.name).join(', '), maxFileMB), 'error');
    if (!files.length && !dropped.emptyFolders.length) return;
    const withFolders = files.some(f => f.path.includes('/')) || dropped.emptyFolders.length > 0;
    const batches = files.length ? batchesOf(files, batchFiles, batchMB * 1024 * 1024) : [[]];
    uploadingRef.current = true;
    setUploading(true);
    let sent = 0;
    let folders = 0;
    try {
      for (const [i, batch] of batches.entries()) {
        const res = await onUploadBatch({
          files: batch.map(f => f.file),
          paths: withFolders ? batch.map(f => f.path) : undefined,
          emptyFolders: i === 0 && dropped.emptyFolders.length ? dropped.emptyFolders : undefined,
          folderId: into,
        });
        sent += res.files;
        folders += res.folders ?? 0;
      }
      toast(sent ? t.uploaded(sent) : t.foldersMade(folders), 'success');
    } catch (err) {
      // What went up stays: say how much, and why the rest did not.
      const why = errorMessage(err, t.failed);
      toast(sent ? t.partlyUploaded(sent, files.length, why) : why, 'error');
    } finally {
      uploadingRef.current = false;
      setUploading(false);
      await onChanged();
    }
  }

  // Dragging from the computer: anywhere on the card drops into the folder on screen, on a folder row into that folder.
  // The counter keeps the highlight steady while the pointer crosses the rows inside the card.
  const [dragOver, setDragOver] = useState(false);
  const [dropFolder, setDropFolder] = useState<string | null>(null);
  const dragDepth = useRef(0);
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  // Never let the browser open a file dropped here, even for somebody who cannot upload.
  const blockDrop = {
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); },
    onDrop: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); },
  };
  const cardDrag = canUpload ? {
    onDragEnter: (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth.current += 1; setDragOver(true); },
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); },
    onDragLeave: (e: DragEvent) => { if (!hasFiles(e)) return; dragDepth.current = Math.max(dragDepth.current - 1, 0); if (!dragDepth.current) { setDragOver(false); setDropFolder(null); } },
    // Caught before the drop zone of an empty folder sees it: that zone takes plain files only, and a folder dropped on
    // it must keep its folders too.
    onDropCapture: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      dragDepth.current = 0;
      setDragOver(false);
      const into = dropFolder ?? folder;
      setDropFolder(null);
      if (uploadingRef.current) { toast(t.waitUpload, 'info'); return; }
      if (loading) { toast(t.waitFolder, 'info'); return; }
      void readDropped(e.dataTransfer).then(dropped => upload(dropped, into)).catch(() => toast(t.failed, 'error'));
    },
  } : blockDrop;
  // A folder made here takes files dropped on it; a read-only one does not.
  const rowDrag = (f: FileBrowserFolder) => (canUpload && !f.readOnly ? {
    onDragEnter: (e: DragEvent) => { if (hasFiles(e)) setDropFolder(f.id); },
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); if (dropFolder !== f.id) setDropFolder(f.id); } },
  } : {
    onDragEnter: (e: DragEvent) => { if (hasFiles(e)) setDropFolder(null); },
  });

  async function download(file: FileBrowserFile) {
    try {
      downloadBlob(await getFile(file, false), file.name);
    } catch (err) {
      toast(errorMessage(err, t.failed), 'error');
    }
  }

  const previewRequest = useRef(0);
  async function preview(file: FileBrowserFile) {
    const mine = ++previewRequest.current;
    try {
      const blob = await getFile(file, true);
      if (mine !== previewRequest.current) return;
      const type = blob.type || (isPdf(file) ? 'application/pdf' : 'image/*');
      setPreviewing({ file, url: URL.createObjectURL(blob), type });
    } catch (err) {
      if (mine === previewRequest.current) toast(errorMessage(err, t.failed), 'error');
    }
  }

  // The images of the folder on screen, in its order: an image open in the preview goes to the one before or after it,
  // with the buttons beside it or the arrow keys.
  const images = (listing?.files ?? []).filter(f => f.previewable && !isPdf(f));
  const imageIndex = previewing && !isPdf(previewing.file) ? images.findIndex(f => f.id === previewing.file.id) : -1;
  const goTo = (step: number) => {
    const next = images[imageIndex + step];
    if (imageIndex >= 0 && next) void preview(next);
  };
  useEffect(() => {
    if (imageIndex < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  async function zip(folderId: string | null, name: string) {
    setZipping(true);
    toast(t.preparingZip, 'info');
    try {
      const { blob, fileName } = await getZip(folderId, name);
      downloadBlob(blob, fileName);
    } catch (err) {
      toast(errorMessage(err, t.failed), 'error');
    } finally {
      setZipping(false);
    }
  }

  async function askDelete(target: FileBrowserTarget) {
    if (target.kind === 'file') { setDeleting({ target, files: 1, folders: 0, allowed: true }); return; }
    try {
      const s = await folderSummary(target.item.id);
      setDeleting({ target, files: s.files, folders: s.folders, allowed: s.canDelete });
    } catch (err) {
      toast(errorMessage(err, t.failed), 'error');
    }
  }

  async function confirmDelete() {
    const d = deleting;
    setDeleting(null);
    if (!d) return;
    try {
      await remove(d.target);
      toast(t.deleted, 'success');
      await onChanged();
    } catch (err) {
      toast(errorMessage(err, t.failed), 'error');
    }
  }

  const fileActions = (f: FileBrowserFile): RowAction[] => [
    ...(f.previewable ? [{ icon: FiEye, label: t.preview, onClick: () => void preview(f) }] : []),
    { icon: FiDownload, label: t.download, onClick: () => void download(f) },
    ...(f.canEdit ? [
      { icon: FiEdit2, label: t.rename, onClick: () => setNaming({ mode: 'rename', target: { kind: 'file', item: f } }) },
      { icon: FiMove, label: t.moveTo, onClick: () => setMoving({ kind: 'file', item: f }) },
      { icon: FiTrash2, label: t.delete, danger: true, onClick: () => void askDelete({ kind: 'file', item: f }) },
    ] : []),
  ];
  const folderActions = (f: FileBrowserFolder): RowAction[] => [
    { icon: FiDownload, label: t.downloadFolder, onClick: () => void zip(f.id, f.name) },
    ...(f.canEdit ? [
      { icon: FiEdit2, label: t.rename, onClick: () => setNaming({ mode: 'rename', target: { kind: 'folder', item: f } }) },
      { icon: FiMove, label: t.moveTo, onClick: () => setMoving({ kind: 'folder', item: f }) },
      { icon: FiTrash2, label: t.delete, danger: true, onClick: () => void askDelete({ kind: 'folder', item: f }) },
    ] : []),
  ];
  const th = 'px-4 py-2.5 pmg-eyebrow text-gray-500 dark:text-gray-400';

  return (
    <>
      <div {...cardDrag} className={`relative ${className}`}>
        <Card padding={false} className={`p-4 sm:p-6 transition ${dragOver ? 'ring-2 ring-(--premium-red) ring-offset-2 ring-offset-transparent' : ''}`}>
          {/* While files are dragged over the card: where they will land. */}
          {dragOver && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center">
              <span className="rounded-full px-4 py-2 text-sm font-semibold text-white shadow-lg" style={{ backgroundColor: 'var(--premium-red)' }}>
                <FiUpload size={14} className="mr-1.5 inline" />
                {t.dropInto((dropFolder ? listing?.folders.find(x => x.id === dropFolder)?.name : current?.name) ?? t.root)}
              </span>
            </div>
          )}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id={id} className="pmg-bracket font-heading text-sm font-extrabold text-gray-900 dark:text-gray-100">{t.title}</h2>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              {canUpload && (
                <Button variant="secondary" size="sm" disabled={loading} onClick={() => setNaming({ mode: 'new' })} className="max-sm:flex-1 max-sm:justify-center">
                  <FiFolderPlus size={13} /> {t.newFolder}
                </Button>
              )}
              {canUpload && (
                <Button size="sm" disabled={uploading || loading} onClick={() => picker.current?.click()} className="max-sm:flex-1 max-sm:justify-center">
                  <FiUpload size={13} /> {uploading ? t.uploading : t.upload}
                </Button>
              )}
              {canUpload && (
                <Button variant="secondary" size="sm" disabled={uploading || loading} onClick={() => folderPicker.current?.click()} className="max-sm:flex-1 max-sm:justify-center">
                  <FiFolder size={13} /> {t.uploadFolder}
                </Button>
              )}
              <Button variant="secondary" size="sm" disabled={zipping || loading || !rows} onClick={() => void zip(folder, current?.name ?? t.root)} className="max-sm:flex-1 max-sm:justify-center">
                <FiDownload size={13} /> {folder ? t.downloadFolder : t.downloadAll}
              </Button>
            </div>
          </div>

          {/* Where we are, inside a folder: the top level, then each folder down to this one. */}
          {folder && (
            <Breadcrumbs
              className="mb-4"
              ariaLabel={t.title}
              items={[{ label: t.root, onClick: () => onOpenFolder(null) }, ...crumbs.map(c => ({ label: c.name, onClick: () => onOpenFolder(c.id) }))]}
            />
          )}

          {listing?.readOnly && <div className="mb-4"><Alert variant="info" text={t.readOnly} /></div>}
          {canUpload && !loading && listing && rows === 0 ? (
            <FileDropzone onFiles={files => void upload(files)} maxSizeMB={maxFileMB} label={uploading ? t.uploading : t.dropLabel} hint={t.dropHint(maxFileMB)} />
          ) : null}
          <input
            ref={picker}
            type="file"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={e => { const picked = Array.from(e.target.files ?? []); e.target.value = ''; void upload(picked); }}
          />
          {/* A whole folder from the computer, with its folders (the browser's folder picker). */}
          <input
            ref={folderPicker}
            type="file"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            {...{ webkitdirectory: '', directory: '' }}
            onChange={e => { const picked = pickedFolder(e.target.files); e.target.value = ''; void upload(picked); }}
          />
          {failed && <FieldError message={t.loadFailed} scope="form" />}

          {!failed && (rows > 0 || (loading && !listing) || (!canUpload && listing)) && (
            <ScrollableTable maxHeight="none" dragToScroll>
              <table className={`w-full text-sm transition-opacity ${loading && listing ? 'pointer-events-none opacity-50' : ''}`} aria-busy={loading}>
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 dark:border-white/20 dark:bg-white/5">
                    <th className={`${th} text-left`}>{t.colName}</th>
                    <th className={`${th} hidden text-right sm:table-cell`}>{t.colSize}</th>
                    <th className={`${th} hidden text-left md:table-cell`}>{t.colBy}</th>
                    <th className={`${th} hidden text-left md:table-cell`}>{t.colDate}</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {loading && !listing && <TablePlaceholderRow colSpan={5} loading loadingText={t.loading} />}
                  {!loading && listing && rows === 0 && <TablePlaceholderRow colSpan={5} emptyText={t.empty} />}
                  {listing?.folders.map(f => (
                    <tr
                      key={f.id}
                      {...rowDrag(f)}
                      onClick={() => onOpenFolder(f.id)}
                      className={`cursor-pointer border-b border-gray-50 transition hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/5 ${dropFolder === f.id ? 'bg-(--premium-red-light) outline-2 -outline-offset-2 outline-dashed outline-(--premium-red) dark:bg-[#E62027]/15' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <button type="button" onClick={e => { e.stopPropagation(); onOpenFolder(f.id); }} aria-label={t.open(f.name)} className="flex items-center gap-2.5 text-left">
                          <FiFolder size={16} className="shrink-0" style={{ color: 'var(--premium-red)' }} aria-hidden="true" />
                          <span className="font-medium text-gray-900 dark:text-gray-100">{f.name}</span>
                          {f.readOnly && <StatusBadge tone="neutral" label={t.readOnlyBadge} />}
                        </button>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-right text-gray-500 sm:table-cell dark:text-gray-400">{t.items(f.count)}</td>
                      <td className="hidden px-4 py-3 text-gray-500 md:table-cell dark:text-gray-400">{f.createdByName ?? '-'}</td>
                      <td className="hidden px-4 py-3 md:table-cell" />
                      <td className="whitespace-nowrap px-4 py-2 text-right" onClick={e => e.stopPropagation()}>
                        <RowActions actions={folderActions(f)} />
                      </td>
                    </tr>
                  ))}
                  {listing?.files.map(f => (
                    <tr key={f.id} onDragEnter={() => setDropFolder(null)} className="border-b border-gray-50 transition hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/5">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void (f.previewable ? preview(f) : download(f))}
                          aria-label={f.previewable ? `${t.preview}: ${f.name}` : `${t.download}: ${f.name}`}
                          className="flex items-center gap-2.5 text-left hover:underline"
                        >
                          <FileKindIcon name={f.name} />
                          <span className="break-all text-gray-900 dark:text-gray-100">{f.name}</span>
                        </button>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-right tabular-nums text-gray-500 sm:table-cell dark:text-gray-400">{formatFileSize(f.size, lang === 'fr' ? 'fr' : 'en')}</td>
                      <td className="hidden px-4 py-3 text-gray-500 md:table-cell dark:text-gray-400">{f.addedByName ?? '-'}</td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-gray-500 md:table-cell dark:text-gray-400">{f.createdAt ? dayOf(f.createdAt) : '-'}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right">
                        <RowActions actions={fileActions(f)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollableTable>
          )}
        </Card>
      </div>

      {naming && (
        <NameModal
          t={t}
          title={naming.mode === 'new' ? t.newFolderTitle : t.renameTitle(naming.target.item.name)}
          label={naming.mode === 'new' || naming.target.kind === 'folder' ? t.folderNameLabel : t.fileNameLabel}
          initial={naming.mode === 'new' ? '' : naming.target.item.name}
          submitLabel={naming.mode === 'new' ? t.create : t.save}
          errorMessage={errorMessage}
          onClose={() => setNaming(null)}
          onSubmit={async name => {
            if (naming.mode === 'new') await createFolder(name, folder);
            else await rename(naming.target, name);
            setNaming(null);
            toast(t.saved, 'success');
            await onChanged();
          }}
        />
      )}

      {moving && (
        <MoveModal
          t={t}
          target={moving}
          from={folder}
          loadFolderTree={loadFolderTree}
          errorMessage={errorMessage}
          onClose={() => setMoving(null)}
          onMove={async to => { await move(moving, to); setMoving(null); toast(t.saved, 'success'); await onChanged(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={deleting?.allowed ? confirmDelete : undefined}
        confirmBlocked={!deleting?.allowed}
        tone="danger"
        icon={FiTrash2}
        title={deleting ? (deleting.target.kind === 'file' ? t.deleteFileTitle(deleting.target.item.name) : t.deleteFolderTitle(deleting.target.item.name)) : ''}
        message={!deleting ? '' : !deleting.allowed ? t.deleteFolderNotAllowed : deleting.target.kind === 'file' ? t.deleteFileMessage : t.deleteFolderMessage(deleting.files, deleting.folders)}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
      />

      {previewing && (
        <Modal onClose={() => setPreviewing(null)} title={previewing.file.name} maxWidth="max-w-4xl">
          <div className="space-y-4">
            {previewing.type === 'application/pdf'
              ? <iframe src={previewing.url} title={previewing.file.name} className="h-[70vh] w-full rounded-lg border border-gray-200 dark:border-white/20" />
              : (
                <div className="relative">
                  <img src={previewing.url} alt={previewing.file.name} className="mx-auto max-h-[70vh] w-full rounded-lg object-contain" />
                  {images.length > 1 && imageIndex >= 0 && (
                    <>
                      <IconButton
                        aria-label={t.previousImage}
                        disabled={imageIndex === 0}
                        onClick={() => goTo(-1)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full! bg-white/90 shadow-md ring-1 ring-gray-200 disabled:opacity-30 dark:bg-(--premium-steel-grey)/90 dark:ring-white/20"
                      >
                        <FiChevronLeft size={20} />
                      </IconButton>
                      <IconButton
                        aria-label={t.nextImage}
                        disabled={imageIndex === images.length - 1}
                        onClick={() => goTo(1)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full! bg-white/90 shadow-md ring-1 ring-gray-200 disabled:opacity-30 dark:bg-(--premium-steel-grey)/90 dark:ring-white/20"
                      >
                        <FiChevronRight size={20} />
                      </IconButton>
                    </>
                  )}
                </div>
              )}
            {images.length > 1 && imageIndex >= 0 && (
              <p className="text-center text-xs text-gray-500 dark:text-gray-400" aria-live="polite">{t.imageOf(imageIndex + 1, images.length)}</p>
            )}
            <FormActions>
              <Button variant="secondary" onClick={() => setPreviewing(null)}>{t.close}</Button>
              <Button onClick={() => void download(previewing.file)}><FiDownload size={14} /> {t.download}</Button>
            </FormActions>
          </div>
        </Modal>
      )}

      {uploading && <span className="sr-only" role="status">{t.uploading}</span>}
    </>
  );
}

function NameModal({ t, title, label, initial, submitLabel, errorMessage, onSubmit, onClose }: {
  t: FileBrowserLabels; title: string; label: string; initial: string; submitLabel: string;
  errorMessage: (err: unknown, fallback: string) => string; onSubmit: (name: string) => Promise<void>; onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    try {
      await onSubmit(name.trim());
    } catch (err) {
      setError(errorMessage(err, t.failed));
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal onClose={onClose} title={title} maxWidth="max-w-md" dismissable={!saving}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <div>
          <FormLabel required htmlFor="file-browser-name">{label}</FormLabel>
          <Input id="file-browser-name" autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={255} className="input-field w-full" />
        </div>
        {error && <Alert variant="error" text={error} />}
        <FormActions>
          <Button type="button" variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" disabled={saving || !name.trim()}>{submitLabel}</Button>
        </FormActions>
      </form>
    </Modal>
  );
}

// "Move to...": the folders as a tree, the item itself (and, for a folder, everything inside it) left out. It starts
// with nothing picked, and the folder the item is already in cannot be picked.
function MoveModal({ t, target, from, loadFolderTree, errorMessage, onClose, onMove }: {
  t: FileBrowserLabels; target: FileBrowserTarget; from: string | null;
  loadFolderTree: FileBrowserProps['loadFolderTree']; errorMessage: (err: unknown, fallback: string) => string;
  onClose: () => void; onMove: (to: string | null) => Promise<void>;
}) {
  const [tree, setTree] = useState<{ id: string; parentId: string | null; name: string }[] | null>(null);
  // undefined: nothing picked yet (null is the top level).
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    loadFolderTree().then(setTree).catch(() => setError(t.loadFailed));
  }, [loadFolderTree, t.loadFailed]);

  const rows = useMemo(() => {
    if (!tree) return [];
    const children = new Map<string | null, typeof tree>();
    for (const f of tree) children.set(f.parentId, [...(children.get(f.parentId) ?? []), f]);
    const excluded = new Set<string>();
    if (target.kind === 'folder') {
      const walk = (folderId: string) => { excluded.add(folderId); (children.get(folderId) ?? []).forEach(f => walk(f.id)); };
      walk(target.item.id);
    }
    const out: { id: string; name: string; depth: number }[] = [];
    const add = (parent: string | null, depth: number) => {
      for (const f of children.get(parent) ?? []) {
        if (excluded.has(f.id)) continue;
        out.push({ id: f.id, name: f.name, depth });
        add(f.id, depth + 1);
      }
    };
    add(null, 1);
    return out;
  }, [tree, target]);

  async function submit() {
    if (picked === undefined) return;
    setSaving(true);
    setError('');
    try {
      await onMove(picked);
    } catch (err) {
      setError(errorMessage(err, t.failed));
    } finally {
      setSaving(false);
    }
  }

  const option = (folderId: string | null, name: string, depth: number) => (
    <button
      key={folderId ?? 'root'}
      type="button"
      role="radio"
      aria-checked={picked === folderId}
      disabled={folderId === from}
      onClick={() => setPicked(folderId)}
      style={{ paddingLeft: `${0.75 + depth * 1.1}rem` }}
      className={`flex w-full items-center gap-2 rounded-lg py-2 pr-3 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${picked === folderId ? 'bg-(--premium-red-light) font-semibold text-gray-900 dark:bg-[#E62027]/15 dark:text-gray-100' : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/5'}`}
    >
      <FiFolder size={14} className="shrink-0" style={{ color: 'var(--premium-red)' }} aria-hidden="true" />
      {name}
    </button>
  );

  return (
    <Modal onClose={onClose} title={t.moveTitle(target.item.name)} maxWidth="max-w-md" dismissable={!saving}>
      <div className="space-y-4">
        <div role="radiogroup" aria-label={t.moveTo} className="max-h-80 overflow-y-auto rounded-xl border border-gray-100 p-1 dark:border-white/10">
          {option(null, t.rootFolder, 0)}
          {rows.map(r => option(r.id, r.name, r.depth))}
        </div>
        {error && <Alert variant="error" text={error} />}
        <FormActions>
          <Button type="button" variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="button" disabled={saving || !tree || picked === undefined || picked === from} onClick={() => void submit()}>{t.moveHere}</Button>
        </FormActions>
      </div>
    </Modal>
  );
}

// A file row's icon, in its kind's color (a zip, a PDF, a Word file, an image...).
function FileKindIcon({ name }: { name: string }) {
  const kind = attachmentKind(name);
  const { Icon, text } = FILE_KIND_STYLE[kind];
  return <Icon size={16} className={`shrink-0 ${text}`} data-kind={kind} aria-hidden="true" />;
}
