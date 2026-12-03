import { FiArchive, FiFile, FiFileText, FiFilm, FiGrid, FiImage, FiMonitor, FiMusic } from 'react-icons/fi';
import type { IconType } from 'react-icons';

// What a file is, from its name - shared by AttachmentTile and FileBrowser so a zip, a PDF or a Word file looks the
// same everywhere.
export type AttachmentKind = 'pdf' | 'image' | 'archive' | 'document' | 'spreadsheet' | 'presentation' | 'video' | 'audio' | 'other';

const EXTENSION_KIND: Record<string, AttachmentKind> = {
  pdf: 'pdf',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', heic: 'image', tif: 'image', tiff: 'image',
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive', tgz: 'archive', bz2: 'archive', xz: 'archive',
  doc: 'document', docx: 'document', odt: 'document', rtf: 'document', pages: 'document',
  xls: 'spreadsheet', xlsx: 'spreadsheet', xlsm: 'spreadsheet', ods: 'spreadsheet', csv: 'spreadsheet', numbers: 'spreadsheet',
  ppt: 'presentation', pptx: 'presentation', odp: 'presentation', key: 'presentation',
  mp4: 'video', mov: 'video', avi: 'video', mkv: 'video', webm: 'video',
  mp3: 'audio', wav: 'audio', m4a: 'audio', ogg: 'audio', flac: 'audio',
};

// What a file is, by its name's extension first and the tile's type second: it picks the icon and its color.
export function attachmentKind(name: string, type?: 'pdf' | 'image' | 'other'): AttachmentKind {
  const ext = /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase();
  if (ext && EXTENSION_KIND[ext]) return EXTENSION_KIND[ext];
  if (type === 'pdf' || type === 'image') return type;
  return 'other';
}

// The icon of each kind, with two ways to color it: `box` (a tinted square, the icon in the kind's color - an
// attachment tile) and `text` (only the icon's color - a row in a file list).
export const FILE_KIND_STYLE: Record<AttachmentKind, { Icon: IconType; box: string; text: string }> = {
  pdf: { Icon: FiFileText, box: 'bg-(--premium-red-light) text-(--premium-red)', text: 'text-(--premium-red)' },
  image: { Icon: FiImage, box: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300', text: 'text-violet-600 dark:text-violet-300' },
  archive: { Icon: FiArchive, box: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300', text: 'text-amber-600 dark:text-amber-300' },
  document: { Icon: FiFileText, box: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300', text: 'text-blue-600 dark:text-blue-300' },
  spreadsheet: { Icon: FiGrid, box: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300', text: 'text-emerald-600 dark:text-emerald-300' },
  presentation: { Icon: FiMonitor, box: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300', text: 'text-orange-600 dark:text-orange-300' },
  video: { Icon: FiFilm, box: 'bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300', text: 'text-pink-600 dark:text-pink-300' },
  audio: { Icon: FiMusic, box: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300', text: 'text-sky-600 dark:text-sky-300' },
  other: { Icon: FiFile, box: 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-300', text: 'text-gray-400' },
};

