import { useEffect, useId, useMemo, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { Modal } from '../Modal';
import { FormLabel } from '../FormLabel';
import { Button } from '../Button';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { UserFacingError } from '../ConversationThread/errors';
import { ImageAttachmentPicker, type ImageAttachmentPickerStrings } from '../ImageAttachments/ImageAttachments';
import { matchesSearch } from '../../lib/searchText';
import type { RecipientPerson } from '../RecipientPickerModal/RecipientPickerModal';
import type { ChatsStrings, NewChatFields } from './types';

const MESSAGE_MAX = 2000;
const NAME_MAX = 80;

export interface NewChatModalProps {
  fetchPeople: () => Promise<RecipientPerson[]>;
  onCreate: (fields: NewChatFields) => Promise<{ id: string }>;
  // With the chat it went to: a new one, or the one already open with that person.
  onCreated: (chatId: string) => void;
  onClose: () => void;
  strings: ChatsStrings;
  // Lets the first message carry images; omit to leave them out.
  images?: ImageAttachmentPickerStrings;
}

// Pick the people, write, send. One person is the chat with them (the same one every time); two or more is a group,
// which may get a name.
export function NewChatModal({ fetchPeople, onCreate, onCreated, onClose, strings, images }: NewChatModalProps) {
  const [people, setPeople] = useState<RecipientPerson[] | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const ids = { search: useId(), name: useId(), body: useId() };

  useEffect(() => {
    let live = true;
    fetchPeople().then((list) => live && setPeople(list), () => live && setPeople([]));
    return () => {
      live = false;
    };
  }, [fetchPeople]);

  const q = query.trim();
  const visible = useMemo(() => (people ?? []).filter((p) => !q || matchesSearch(q, `${p.name} ${p.sub ?? ''}`)), [people, q]);
  const group = selected.size > 1;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function send() {
    const text = body.trim();
    if (!selected.size || !text || sending) return;
    setSending(true);
    setError('');
    try {
      const memberIds = (people ?? []).filter((p) => selected.has(p.id)).map((p) => p.id);
      const { id } = await onCreate({ memberIds, name: group ? name.trim() : '', body: text, ...(files.length ? { files } : {}) });
      onCreated(id);
    } catch (e) {
      setError(e instanceof UserFacingError ? e.message : strings.startError);
      setSending(false);
    }
  }

  return (
    <Modal onClose={onClose} title={strings.newChatTitle} maxWidth="max-w-lg" dismissable={!sending}>
      <div className="space-y-4">
        <div>
          <FormLabel text={strings.peopleLabel} htmlFor={ids.search} />
          <div className="relative">
            <FiSearch size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
            <Input id={ids.search} type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={strings.peopleSearchPlaceholder} className="input-field w-full pl-8" />
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{strings.selectedCount(selected.size)}</p>
          <ul className="mt-2 max-h-56 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 dark:divide-white/10 dark:border-white/15">
            {people === null ? (
              <li className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400">{strings.loadingLabel}</li>
            ) : !visible.length ? (
              <li className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400">{strings.noPeopleFound}</li>
            ) : (
              visible.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-white/5">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="h-4 w-4 shrink-0" style={{ accentColor: 'var(--premium-red)' }} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                      {p.sub && <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{p.sub}</span>}
                    </span>
                  </label>
                </li>
              ))
            )}
          </ul>
        </div>

        {group && (
          <div>
            <FormLabel text={strings.groupNameLabel} htmlFor={ids.name} optional />
            <Input id={ids.name} value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder={strings.groupNameHint} />
          </div>
        )}

        <div>
          <FormLabel text={strings.firstMessageLabel} htmlFor={ids.body} required />
          <Textarea id={ids.body} rows={3} value={body} maxLength={MESSAGE_MAX} onChange={(e) => setBody(e.target.value)} placeholder={strings.firstMessagePlaceholder} />
          {images && <ImageAttachmentPicker files={files} onChange={setFiles} strings={images} disabled={sending} className="mt-2" />}
        </div>

        {error && <p className="text-sm" style={{ color: 'var(--premium-red)' }}>{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" size="md" onClick={onClose} disabled={sending}>{strings.cancelLabel}</Button>
          <Button variant="primary" size="md" onClick={send} disabled={!selected.size || !body.trim() || sending}>{strings.startChatLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}
