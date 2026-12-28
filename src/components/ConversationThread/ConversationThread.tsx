import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { FiCheck, FiSend } from 'react-icons/fi';
import type { ChatMessage } from './types';
import { Avatar } from './avatar';
import { UserFacingError } from './errors';
import { AttachmentImages, ImageAttachmentPicker } from '../ImageAttachments/ImageAttachments';
import type { ImageAttachmentPickerStrings } from '../ImageAttachments/ImageAttachments';

export interface ConversationThreadStrings {
  placeholder: string;
  send: string;
  readTooltipRead: string;
  readTooltipUnread: string;
  loadError: string;
  sendError: string;
  // The composer offers to attach images only when the thread has `getAttachmentUrl`
  // AND all five of these. There are no built in words: an app that wants image
  // sending supplies them in its own language.
  attachImagesLabel?: string;
  removeImageLabel?: string;
  imageTooLargeLabel?: string;
  tooManyImagesLabel?: string;
  unsupportedImageLabel?: string;
  // The divider between days of messages (WhatsApp-style). Falls back to a plain formatted date when omitted.
  todayLabel?: string;
  yesterdayLabel?: string;
}

function pickerStrings(s: ConversationThreadStrings): ImageAttachmentPickerStrings | null {
  const { attachImagesLabel, removeImageLabel, imageTooLargeLabel, tooManyImagesLabel, unsupportedImageLabel } = s;
  if (!attachImagesLabel || !removeImageLabel || !imageTooLargeLabel || !tooManyImagesLabel || !unsupportedImageLabel) return null;
  return {
    addLabel: attachImagesLabel,
    removeLabel: removeImageLabel,
    tooLargeLabel: imageTooLargeLabel,
    tooManyLabel: tooManyImagesLabel,
    unsupportedLabel: unsupportedImageLabel,
  };
}

export interface ConversationThreadProps {
  // A new function means another conversation (or a reason to read again): the thread is fetched again and the polling
  // restarts. Pass a STABLE one (useCallback keyed on what it reads), or an inline function restarts it on every render.
  fetchFn: () => Promise<ChatMessage[]>;
  onSend: (body: string, files?: File[]) => Promise<ChatMessage>;
  // Turns on images: shows them under each message and lets the composer attach
  // them. Resolves an attachment id to a short-lived URL.
  getAttachmentUrl?: (attachmentId: string) => Promise<string>;
  // Called whenever this thread is visible and focused - on mount, and again
  // each time a new message arrives while still being looked at. Safe to call
  // repeatedly (every real backend treats this as "set last_read_at = now",
  // not a one-shot transition), so this never needs an explicit "is this
  // already read" input from the caller.
  // `lastMessageId`: the last message on screen when it is called (see BroadcastDataProps.onMarkRead).
  onMarkRead?: (lastMessageId?: string) => void | Promise<void>;
  currentUserId: string | undefined;
  strings: ConversationThreadStrings;
  // Matches both apps' own current choice.
  pollIntervalMs?: number;
  // Return true while polling should wait (an app that was told "too many requests" says so here). The regular
  // checks skip their turn; the next one after it returns false runs as usual.
  pausePolling?: () => boolean;
  // A closed conversation - hides the composer, shows disabledMessage instead.
  disabled?: boolean;
  disabledMessage?: string;
  onAuthorClick?: (authorId: string) => void;
}

function sameCalendarDay(a: string, b: string): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

// What the divider between two days of messages says: "Today"/"Yesterday" when the app gave those words, else a
// plain formatted date (the year only when it isn't this one).
function dayLabel(iso: string, strings: ConversationThreadStrings): string {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (strings.todayLabel && sameCalendarDay(iso, now.toISOString())) return strings.todayLabel;
  if (strings.yesterdayLabel && sameCalendarDay(iso, yesterday.toISOString())) return strings.yesterdayLabel;
  const d = new Date(iso);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

function DateDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-1">
      <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-medium text-gray-500 dark:bg-white/10 dark:text-gray-400">{label}</span>
    </div>
  );
}

function Ticks({ read, strings }: { read: boolean; strings: ConversationThreadStrings }) {
  return (
    <span className="ml-1.5 inline-flex -space-x-1.5" title={read ? strings.readTooltipRead : strings.readTooltipUnread}>
      <FiCheck size={12} className="text-white/70" />
      <FiCheck size={12} className={read ? 'text-sky-300' : 'text-transparent'} />
    </span>
  );
}

// One turn in the thread. `mine` decides the side; the author's name is
// always shown regardless - relying on "unlabeled = you" only works when
// there's exactly one possible viewer, which a shared/multi-admin thread
// never guarantees.
function MessageBubble({
  message,
  mine,
  strings,
  onAuthorClick,
  getAttachmentUrl,
}: {
  message: ChatMessage;
  mine: boolean;
  strings: ConversationThreadStrings;
  onAuthorClick?: (authorId: string) => void;
  getAttachmentUrl?: (attachmentId: string) => Promise<string>;
}) {
  const nameLabel = onAuthorClick ? (
    <button type="button" onClick={() => onAuthorClick(message.authorId)} className="hover:underline">
      {message.authorName ?? '?'}
    </button>
  ) : (
    message.authorName ?? '?'
  );
  if (mine) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2.5" style={{ backgroundColor: 'var(--premium-red-dark)' }}>
          <p className="mb-0.5 text-[11px] font-semibold text-white/70">{nameLabel}</p>
          <p className="whitespace-pre-wrap text-sm text-white">{message.body}</p>
          <AttachmentImages attachments={message.attachments} getUrl={getAttachmentUrl} className="mt-1.5 justify-end" />
          <div className="flex items-center justify-end text-[10px] text-white/70">
            <span>{new Date(message.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
            {message.read !== undefined && <Ticks read={message.read} strings={strings} />}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2">
      <Avatar name={message.authorName} onClick={onAuthorClick ? () => onAuthorClick(message.authorId) : undefined} />
      <div className="min-w-0 max-w-[85%]">
        <p className="mb-0.5 text-[11px] text-gray-400">{nameLabel}</p>
        <div className="inline-block rounded-2xl rounded-tl-sm border border-gray-100 bg-white px-3.5 py-2.5 dark:border-white/20 dark:bg-(--premium-steel-grey)">
          <p className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-100">{message.body}</p>
          <AttachmentImages attachments={message.attachments} getUrl={getAttachmentUrl} className="mt-1.5" />
        </div>
        <p className="mt-0.5 text-[10px] text-gray-400">
          {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}

function Composer({
  onSend,
  strings,
  imageStrings,
}: {
  onSend: (body: string, files?: File[]) => Promise<void>;
  strings: ConversationThreadStrings;
  imageStrings: ImageAttachmentPickerStrings | null;
}) {
  const [value, setValue] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  async function submit() {
    const trimmed = value.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      await (files.length ? onSend(trimmed, files) : onSend(trimmed));
      setValue('');
      setFiles([]);
    } catch (e) {
      // The server's own reason (an unsupported file, a rate limit) when the app passes it on.
      setError(e instanceof UserFacingError ? e.message : strings.sendError);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-2">
        {imageStrings && (
          <ImageAttachmentPicker files={files} onChange={setFiles} strings={imageStrings} disabled={sending} compact className="contents" />
        )}
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 2000))}
          onKeyDown={onKeyDown}
          rows={1}
          disabled={sending}
          placeholder={strings.placeholder}
          aria-label={strings.placeholder}
          // text-base, not text-sm - iOS Safari auto-zooms on focus for any
          // text-entry element under 16px, and doesn't reliably zoom back out.
          className="max-h-24 min-w-0 flex-1 resize-none overflow-y-auto rounded-2xl border border-gray-200 bg-white px-3.5 py-2 text-base text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-(--premium-red)/20 disabled:opacity-60 dark:border-white/20 dark:bg-(--premium-dark-grey) dark:text-gray-100"
        />
        <button
          type="button"
          onClick={submit}
          disabled={sending || !value.trim()}
          aria-label={strings.send}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-30"
          style={{ backgroundColor: 'var(--premium-red)' }}
        >
          <FiSend size={14} />
        </button>
      </div>
      {error && <p className="mt-1 text-xs" style={{ color: 'var(--premium-red)' }}>{error}</p>}
    </div>
  );
}

// A single thread of messages: fetches (and polls) its own data, renders
// every turn, and offers a composer. Knows nothing about broadcasts,
// recipients, roles, or routing - see BroadcastInbox for the layer that
// composes several of these into today's Sent/Received pattern.
export function ConversationThread({
  fetchFn,
  onSend,
  onMarkRead,
  currentUserId,
  strings,
  pollIntervalMs = 15_000,
  pausePolling,
  disabled = false,
  disabledMessage,
  onAuthorClick,
  getAttachmentUrl,
}: ConversationThreadProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const messageCountRef = useRef(0);
  // Which load is the latest one. A slow response that arrives after a newer one (polling overlapping
  // itself), after the conversation was swapped for another, or after the thread was closed is dropped
  // instead of overwriting what is on screen.
  const loadSeqRef = useRef(0);
  // Messages sent from this screen that the list has not returned yet.
  const sentRef = useRef<ChatMessage[]>([]);
  const pausePollingRef = useRef(pausePolling);
  pausePollingRef.current = pausePolling;
  // A mark-read attempt that couldn't fire because the tab was unfocused when
  // a new message landed isn't dropped - it's retried the next time this tab
  // is actually focused, mirroring exactly how a human would notice it.
  const pendingMarkReadRef = useRef(false);
  // Whether this thread has been opened and read once: a conversation with no replies yet (a feedback nobody has
  // answered) never changes its message count, so the first load is what marks it read.
  const openedRef = useRef(false);
  // The last message the screen has shown, which is what a look at the conversation covers.
  const lastShownRef = useRef<string | undefined>(undefined);

  const attemptMarkRead = useCallback(() => {
    if (!onMarkRead) return;
    if (document.visibilityState === 'hidden' || !document.hasFocus()) {
      pendingMarkReadRef.current = true;
      return;
    }
    pendingMarkReadRef.current = false;
    Promise.resolve(onMarkRead(lastShownRef.current)).catch(() => {});
  }, [onMarkRead]);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      const next = await fetchFn();
      if (seq !== loadSeqRef.current) return;
      // What this person just sent stays until the list itself carries it, so a check that started before the
      // send cannot make it vanish.
      sentRef.current = sentRef.current.filter((s) => !next.some((m) => m.id === s.id));
      const merged = sentRef.current.length ? [...next, ...sentRef.current] : next;
      setMessages(merged);
      lastShownRef.current = merged.length ? merged[merged.length - 1].id : undefined;
      setError(false);
      if (merged.length !== messageCountRef.current || !openedRef.current) {
        messageCountRef.current = merged.length;
        openedRef.current = true;
        attemptMarkRead();
      }
    } catch {
      if (seq === loadSeqRef.current) setError(true);
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  }, [fetchFn, attemptMarkRead]);

  useEffect(() => {
    // Opening the thread reads it: the first load() marks it read, and so does any later one that brings new
    // messages, so there is no separate mark-read here (a re-run of this effect would otherwise send one more request each time).
    load();
    const interval = setInterval(() => {
      if (document.visibilityState !== 'hidden' && !pausePollingRef.current?.()) load();
    }, pollIntervalMs);
    // Coming back to the tab fires visibilitychange and focus together: one check, not two.
    let lastWake = 0;
    function onFocusOrVisible() {
      if (Date.now() - lastWake < 10_000 || pausePollingRef.current?.()) return;
      lastWake = Date.now();
      load();
      if (pendingMarkReadRef.current) attemptMarkRead();
    }
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('focus', onFocusOrVisible);
    return () => {
      loadSeqRef.current++;
      sentRef.current = [];
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('focus', onFocusOrVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchFn, pollIntervalMs]);

  async function handleSend(body: string, files?: File[]) {
    const message = await (files ? onSend(body, files) : onSend(body));
    // A poll landing while the message was going out must not drop it. Showing a message of another conversation
    // is the one thing to avoid, and that is a different thread instance (give each conversation its own key).
    sentRef.current = [...sentRef.current, message];
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    messageCountRef.current += 1;
  }

  return (
    <div className="space-y-2.5">
      {loading ? (
        <p className="py-4 text-center text-xs text-gray-400">…</p>
      ) : (
        <>
          {/* A failed check keeps the messages already loaded and says so above them. */}
          {error && <p className="py-2 text-center text-xs" style={{ color: 'var(--premium-red)' }}>{strings.loadError}</p>}
          {messages.map((m, i) => (
            <Fragment key={m.id}>
              {(i === 0 || !sameCalendarDay(messages[i - 1].createdAt, m.createdAt)) && <DateDivider label={dayLabel(m.createdAt, strings)} />}
              {m.systemText ? (
                <p className="py-0.5 text-center text-xs text-gray-500 dark:text-gray-400">{m.systemText}</p>
              ) : (
                <MessageBubble message={m} mine={m.authorId === currentUserId} strings={strings} onAuthorClick={onAuthorClick} getAttachmentUrl={getAttachmentUrl} />
              )}
            </Fragment>
          ))}
        </>
      )}
      {disabled ? (
        disabledMessage && <p className="pt-1 text-center text-xs text-gray-400">{disabledMessage}</p>
      ) : (
        <Composer onSend={handleSend} strings={strings} imageStrings={getAttachmentUrl ? pickerStrings(strings) : null} />
      )}
    </div>
  );
}
