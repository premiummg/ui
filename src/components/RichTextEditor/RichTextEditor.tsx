import { ClipboardEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiMaximize2 } from 'react-icons/fi';
import { RichTextToolbar, useRichTextCommands } from './RichTextToolbar';
import { sanitizePastedHtml, sanitizeRichText, isHtmlEmpty, ensureBlockWrapped, normalizeAutoInkColors } from './richTextSanitize';
import { buildResizableImageNode, reattachResizeHandles, stripResizeHandles, readPastedImage, imageFileFromTransfer, readImageFromClipboardApi } from './richTextImages';
import { buildYouTubeNode, hydrateYouTubeNodes, stripYouTubePreviews } from './richTextYouTube';

// Rich text body editor - for a News/Knowledge Base/Documents/Events style
// authoring field, or anywhere else a consumer needs formatted text with
// pasted screenshots and YouTube embeds. Ported from PMG Intranet, which
// itself ported the Solman generator in the "operations-migration" project
// (src/components/solman/DescriptionModal.jsx + imageResize.js) and adapted
// that project's ref/innerHTML copying to a normal controlled value/onChange
// component so it drops straight into a form's existing string state.
//
// Everything it produces is HTML, so every read path has to sanitize - see
// richTextSanitize.ts (and a consuming app's own backend sanitizer, mirroring
// the same allow-list).
//
// Relies on the consumer's own `.input-field`/`.btn-primary` global CSS
// classes (the same convention PasswordInput/AddressAutocomplete already use)
// rather than inlining that styling here, so it stays visually identical to
// the rest of a consumer's own form fields.

const EDITOR_CONTENT_CLASSES =
  'focus:outline-none [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ml-6 [&_ol]:ml-6 [&_ul]:my-2 [&_ol]:my-2 [&_li]:my-1 [&_img]:max-w-full [&_a]:text-brand-600 [&_a]:underline';

// The contentEditable div is written to imperatively (innerHTML) rather than
// rendered from `value`, because re-rendering it on every keystroke would
// reset the caret to the start of the field. `lastRawValue` tracks the last
// `value` this component itself produced (via emit -> onChange) so an
// incoming `value` that is merely our own change echoing back does not
// trigger a caret-destroying re-sync, while a genuinely external change
// (opening an edit form, saving from the expanded editor, a sibling field's
// re-render passing the same unchanged value down again) does not either -
// only a value that actually differs from what this editor last produced
// forces a resync.
//
// What actually lands in the DOM is `ensureBlockWrapped(value)`, not `value`
// verbatim - kept as a separate step from the skip-check above so the two
// don't fight: comparing wrapped-vs-raw on every render would resync (and
// reset the user's live selection) on every keystroke in an unrelated
// sibling field whenever a consumer lifts all its form fields into one state
// object, which most do.
function useEditableSync(editorRef: React.RefObject<HTMLDivElement | null>, value: string, onChange: (html: string) => void) {
  const lastRawValue = useRef<string | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if ((value || '') === lastRawValue.current) return;
    // Sanitized like the read view: a row saved before the backend sanitized it (or text that is not HTML but holds a
    // tag, like "<img src=x onerror=...") must not run in the editor of whoever opens it.
    el.innerHTML = ensureBlockWrapped(sanitizeRichText(value));
    lastRawValue.current = value || '';
    // innerHTML assignment drops the JS listeners the resize handles rely on,
    // and what is stored for a video is only a bare placeholder - both need
    // their editor-only chrome rebuilt.
    reattachResizeHandles(el);
    hydrateYouTubeNodes(el);
    // A post authored black/white in one theme has to stay readable while
    // being *edited* under the other, same as the read-only render path (see
    // RichTextContent) - runs here too, not just there, so opening an old
    // post for editing under the opposite theme doesn't show invisible text.
    normalizeAutoInkColors(el);
  }, [value, editorRef]);

  const [oversized, setOversized] = useState(false);

  const emit = () => {
    const el = editorRef.current;
    if (!el) return;
    // Catches a *live* color pick too (useRichTextCommands' exec calls this
    // right after document.execCommand('foreColor', ...) runs), not just
    // content freshly loaded into the editor - see the sync effect above.
    normalizeAutoInkColors(el);
    // Strip the editor-only chrome back out so none of it reaches the database.
    const html = stripYouTubePreviews(stripResizeHandles(el.innerHTML));
    lastRawValue.current = html;
    onChange(html);
    // Recomputed on every change (paste, delete, resize/align via their own
    // dispatched 'input' event), not just on paste - so the warning clears
    // itself the moment whatever made it too big is gone, instead of staying
    // stuck until the next paste happens to re-check.
    setOversized(totalImageBytes(el) > TOTAL_IMAGE_WARN_BYTES);
  };

  return { emit, oversized };
}

// Backend routes reject a saved body/description over ~1MB (a second layer
// of defense behind the compression in richTextImages.ts - see that file's
// own note on why every paste gets compressed now, no small-file exemption).
// This warns well before that: base64 inflates raw bytes by ~4/3, so this
// stays comfortably under the 1MB *encoded* body the backend actually
// checks, leaving room for the surrounding HTML/text too.
const TOTAL_IMAGE_WARN_BYTES = 700 * 1024;

// Approximates the combined byte size of every base64-embedded <img> already
// in the editor - the thing that actually matters is the *total* across all
// pasted images, not any single one (see richTextImages.ts's note: two
// "small" images combined already reproduced the same hang one huge image
// used to cause alone).
function totalImageBytes(container: HTMLElement | null): number {
  if (!container) return 0;
  let total = 0;
  container.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    const commaIdx = src.indexOf(',');
    if (src.startsWith('data:') && commaIdx !== -1) {
      total += Math.round((src.length - commaIdx - 1) * 0.75);
    }
  });
  return total;
}

// Screenshots are the main reason this editor exists, so a clipboard image is
// inserted as a real resizable node. Pasted *HTML* is sanitized first and
// deliberately cannot carry <img> (see sanitizePastedHtml) - images only ever
// enter through this path, where the source is a local clipboard blob.
function useRichTextPaste(editorRef: React.RefObject<HTMLDivElement | null>, emit: () => void) {
  // The insertion point has to be captured synchronously, while the paste's own selection is still live: the image is
  // read asynchronously (a large one goes through a decode/draw/re-encode round trip, see richTextImages.ts), and by
  // the time it resolves window.getSelection() may no longer say where the paste happened.
  function insertImage(file: File, savedRange: Range | null) {
    readPastedImage(file).then((dataUrl) => {
      const { wrap } = buildResizableImageNode(dataUrl);
      if (savedRange) {
        savedRange.deleteContents();
        savedRange.insertNode(wrap);
        savedRange.setStartAfter(wrap);
        savedRange.collapse(true);
        const liveSel = window.getSelection();
        liveSel?.removeAllRanges();
        liveSel?.addRange(savedRange);
      } else {
        editorRef.current?.appendChild(wrap);
      }
      emit();
    });
  }

  return (e: ClipboardEvent<HTMLDivElement>) => {
    const file = imageFileFromTransfer(e.clipboardData);
    const sel = window.getSelection();
    const savedRange = sel?.rangeCount && editorRef.current?.contains(sel.anchorNode)
      ? sel.getRangeAt(0).cloneRange()
      : null;

    if (!file) {
      const html = e.clipboardData?.getData('text/html');
      if (!html) {
        // A file copied in the file manager can arrive as nothing the event shows (no item, no file). The browser's
        // async clipboard sometimes has it as an image, so it is asked before giving up - and when it has nothing
        // either, what the paste did offer is logged, since that is what it takes to see why.
        const types = Array.from(e.clipboardData?.types ?? []);
        if (types.includes('Files')) {
          e.preventDefault();
          readImageFromClipboardApi().then((found) => {
            if (found) insertImage(found, savedRange);
            else console.warn('[RichTextEditor] a pasted file was not an image it could read', types);
          });
        }
        return;
      }
      e.preventDefault();
      const clean = sanitizePastedHtml(html);
      if (window.getSelection()?.rangeCount) {
        document.execCommand('insertHTML', false, clean);
      } else {
        editorRef.current?.insertAdjacentHTML('beforeend', clean);
      }
      emit();
      return;
    }

    e.preventDefault();
    insertImage(file, savedRange);
  };
}

// An image file dragged in from the desktop or a folder lands where it is dropped. Anything else that is
// dragged (text, a link) keeps the browser's own behaviour.
function useRichTextDrop(editorRef: React.RefObject<HTMLDivElement | null>, emit: () => void) {
  return (e: DragEvent<HTMLDivElement>) => {
    const file = imageFileFromTransfer(e.dataTransfer);
    if (!file) return;
    e.preventDefault();
    const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
    const at = doc.caretRangeFromPoint?.(e.clientX, e.clientY);
    const range = at && editorRef.current?.contains(at.startContainer) ? at : null;
    readPastedImage(file).then((dataUrl) => {
      const { wrap } = buildResizableImageNode(dataUrl);
      if (range) {
        range.insertNode(wrap);
        range.setStartAfter(wrap);
        range.collapse(true);
        const liveSel = window.getSelection();
        liveSel?.removeAllRanges();
        liveSel?.addRange(range);
      } else {
        editorRef.current?.appendChild(wrap);
      }
      emit();
    });
  };
}

// The toolbar's Image button: the picked file goes in at the caret, the same node a pasted screenshot becomes.
function makeImageInserter(insertNodes: (nodes: Node | Node[]) => void) {
  return (file: File) => {
    readPastedImage(file).then((dataUrl) => insertNodes(buildResizableImageNode(dataUrl).wrap));
  };
}

// A video is a contenteditable="false" block, so an empty line is inserted
// after it too - otherwise a video at the very end of a body leaves nowhere to
// put the caret and the author can't keep typing.
function makeYouTubeInserter(insertNodes: (nodes: Node | Node[]) => void) {
  return (videoId: string) => {
    const trailing = document.createElement('div');
    trailing.innerHTML = '<br>';
    insertNodes([buildYouTubeNode(videoId), trailing]);
  };
}

function Placeholder({ text, value }: { text?: string; value: string }) {
  if (!text || !isHtmlEmpty(value)) return null;
  return (
    <div className="pointer-events-none absolute left-3 top-2.5 select-none text-sm text-gray-400 dark:text-gray-500">
      {text}
    </div>
  );
}

// Warns before Save is even clicked, rather than only after a save request
// fails against the backend's own size limit - see TOTAL_IMAGE_WARN_BYTES.
function ImageSizeWarning({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="px-3 py-1.5 text-xs text-amber-600 dark:text-amber-400">
      These images are getting large - consider removing one before saving, or it may fail to save.
    </p>
  );
}

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  maxHeight?: string;
  modalTitle?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write here, or paste a screenshot (Ctrl+V)…',
  minHeight = '140px',
  maxHeight = '260px',
  modalTitle = 'Edit',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const { emit, oversized } = useEditableSync(editorRef, value, onChange);
  const { saveSelection, exec, execHighlight, insertNodes } = useRichTextCommands(editorRef, emit);
  const handlePaste = useRichTextPaste(editorRef, emit);
  const handleDrop = useRichTextDrop(editorRef, emit);
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      {/* Mirrors .input-field's border/radius/dark treatment so the editor sits
          flush with the plain inputs around it; focus-within stands in for
          :focus since the focused node is the inner contentEditable. */}
      <div className="overflow-hidden rounded-lg border border-gray-300 bg-white transition focus-within:border-brand-500 dark:border-white/20 dark:bg-white/10">
        <RichTextToolbar
          exec={exec}
          execHighlight={execHighlight}
          onInsertYouTube={makeYouTubeInserter(insertNodes)}
          onInsertImage={makeImageInserter(insertNodes)}
          trailing={
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); setExpanded(true); }}
              // Enter or Space on the focused button arrives as a click with no pointer (detail 0); a mouse click
              // already ran on mouseDown and must not run twice.
              onClick={(e) => { if (e.detail === 0) setExpanded(true); }}
              title="Open full editor"
              className="ml-auto flex select-none items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-600 dark:hover:text-gray-100"
            >
              <FiMaximize2 size={13} /> Full editor
            </button>
          }
        />
        <div className="relative">
          <Placeholder text={placeholder} value={value} />
          <div
            ref={editorRef}
            contentEditable
            role="textbox"
            aria-multiline="true"
            aria-label={placeholder}
            suppressContentEditableWarning
            onInput={emit}
            onPaste={handlePaste}
            onDrop={handleDrop}
            onKeyUp={saveSelection}
            onMouseUp={saveSelection}
            className={`thin-scrollbar overflow-y-auto px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 ${EDITOR_CONTENT_CLASSES}`}
            style={{ minHeight, maxHeight, wordWrap: 'break-word', overflowWrap: 'break-word' }}
          />
        </div>
        <ImageSizeWarning show={oversized} />
      </div>

      {expanded && (
        <RichTextFullEditor
          title={modalTitle}
          initialHtml={value}
          onSave={(html) => { onChange(html); setExpanded(false); }}
          onClose={() => setExpanded(false)}
        />
      )}
    </>
  );
}

// The expanded editor edits a local draft and only writes back on Save, so
// Cancel genuinely discards. It is portalled to <body> because it is opened
// from inside forms that themselves sit in a Modal - the parent modal's
// backdrop-blur would otherwise become the containing block for this fixed
// overlay, and its overflow-y-auto would clip it.
function RichTextFullEditor({ title, initialHtml, onSave, onClose }: {
  title: string;
  initialHtml: string;
  onSave: (html: string) => void;
  onClose: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(initialHtml || '');
  const [textColor, setTextColor] = useState('#000000');
  const [highlightColor, setHighlightColor] = useState('#ffff00');

  const { emit, oversized } = useEditableSync(editorRef, draft, setDraft);
  const { saveSelection, exec, execHighlight, insertNodes } = useRichTextCommands(editorRef, emit);
  const handlePaste = useRichTextPaste(editorRef, emit);
  const handleDrop = useRichTextDrop(editorRef, emit);

  // Focus the editor and drop the caret at the end, the way opening a document
  // for editing normally behaves.
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, []);

  // Captured on `document` in the capture phase and stopped there, so Escape
  // closes only this editor - a consumer's own Modal's bubble-phase Escape
  // listener would otherwise also close the edit dialog underneath it. The
  // YouTube modal's own Escape handler (bound on `window`, see
  // RichTextToolbar.tsx) fires first when it's open, so this only ever runs
  // when that modal isn't.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return createPortal(
    <div data-pmg-layer="" className="fixed inset-0 z-1050 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm dark:bg-black/60">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-(--premium-dark-grey)">
        <div className="shrink-0 border-b border-gray-200 px-5 py-3 dark:border-white/10">
          <h3 className="font-heading text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        </div>

        <RichTextToolbar
          full
          exec={exec}
          execHighlight={execHighlight}
          onInsertYouTube={makeYouTubeInserter(insertNodes)}
          onInsertImage={makeImageInserter(insertNodes)}
          textColor={textColor}
          setTextColor={setTextColor}
          highlightColor={highlightColor}
          setHighlightColor={setHighlightColor}
        />

        <div className="relative flex-1 overflow-hidden">
          <Placeholder text="Write here, or paste a screenshot (Ctrl+V)…" value={draft} />
          <div
            ref={editorRef}
            contentEditable
            role="textbox"
            aria-multiline="true"
            aria-label="Write here, or paste a screenshot (Ctrl+V)…"
            suppressContentEditableWarning
            onInput={emit}
            onPaste={handlePaste}
            onDrop={handleDrop}
            onKeyUp={saveSelection}
            onMouseUp={saveSelection}
            className={`thin-scrollbar h-full overflow-y-auto px-6 py-4 text-sm text-gray-900 dark:text-gray-100 ${EDITOR_CONTENT_CLASSES}`}
            style={{ wordWrap: 'break-word', overflowWrap: 'break-word' }}
          />
        </div>
        <ImageSizeWarning show={oversized} />

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-200 px-5 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-white/20 dark:text-gray-300 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          <button type="button" onClick={() => onSave(draft)} className="btn-primary px-6 text-sm">
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
