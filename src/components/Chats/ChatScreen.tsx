import { useCallback, useId, useState } from 'react';
import { FiArrowLeft, FiLogOut, FiTrash2, FiUserMinus, FiUserPlus, FiUsers } from 'react-icons/fi';
import { Button } from '../Button';
import { Card } from '../Card';
import { ConfirmDialog } from '../ConfirmDialog';
import { FormLabel } from '../FormLabel';
import { IconButton } from '../IconButton';
import { Input } from '../Input';
import { TextButton } from '../TextButton';
import { Avatar } from '../ConversationThread/avatar';
import { ConversationThread, type ConversationThreadStrings } from '../ConversationThread/ConversationThread';
import { RecipientPickerModal, type RecipientPerson } from '../RecipientPickerModal/RecipientPickerModal';
import { chatTitle, type ChatDetail, type ChatMember, type ChatsProps } from './types';

export interface ChatScreenProps {
  chatId: string;
  onBack: () => void;
  chats: ChatsProps;
  currentUserId: string | undefined;
  threadStrings: ConversationThreadStrings;
  getAttachmentUrl?: (attachmentId: string) => Promise<string>;
  onAuthorClick?: (authorId: string) => void;
  pollIntervalMs?: number;
  pausePolling?: () => boolean;
}

// One chat: who is in it, what can be done with it, and the conversation.
export function ChatScreen({ chatId, onBack, chats, currentUserId, threadStrings, getAttachmentUrl, onAuthorClick, pollIntervalMs, pausePolling }: ChatScreenProps) {
  const { fetchChat, fetchPeople, onSendChatMessage, onMarkChatRead, onAddMembers, onRemoveMember, onRenameChat, onHideChat, strings } = chats;
  const [chat, setChat] = useState<ChatDetail | null>(null);
  const [missing, setMissing] = useState(false);
  // Read again after a change made here (people, name): the conversation then has its new lines.
  const [version, setVersion] = useState(0);
  const [showMembers, setShowMembers] = useState(false);
  const [adding, setAdding] = useState<RecipientPerson[] | null>(null);
  const [removing, setRemoving] = useState<ChatMember | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState<string | null>(null);
  const nameId = useId();

  const fetchMessages = useCallback(async () => {
    const found = await fetchChat(chatId);
    if (!found) {
      setMissing(true);
      return [];
    }
    setChat(found);
    return found.messages;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, fetchChat, version]);

  async function act(run: () => Promise<void>, after?: () => void) {
    setBusy(true);
    setError('');
    try {
      await run();
      after?.();
      setVersion((v) => v + 1);
    } catch {
      setError(strings.actionError);
    } finally {
      setBusy(false);
    }
  }

  const backLink = (
    <TextButton tone="accent" onClick={onBack}>
      <FiArrowLeft size={12} /> {strings.backToChatsLabel}
    </TextButton>
  );

  if (missing) {
    return (
      <div className="space-y-4">
        {backLink}
        <Card padding><p className="py-6 text-center text-sm text-gray-400">{strings.notFoundLabel}</p></Card>
      </div>
    );
  }

  const title = chat ? chatTitle(chat, currentUserId) : '';
  const group = !!chat && !chat.direct;

  async function openAdd() {
    const people = await fetchPeople().catch(() => [] as RecipientPerson[]);
    const inChat = new Set(chat?.members.map((m) => m.id));
    setAdding(people.filter((p) => !inChat.has(p.id)));
  }

  return (
    <div className="space-y-4">
      {backLink}
      <Card padding={false} className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            {chat && <Avatar name={title} />}
            <div className="min-w-0">
              <h2 className="break-words font-heading text-lg font-bold text-gray-900 dark:text-gray-100">{title || strings.loadingLabel}</h2>
              {group && <p className="text-xs text-gray-500 dark:text-gray-400">{strings.membersLabel(chat.members.length)}</p>}
            </div>
          </div>
          {chat && (
            <div className="flex shrink-0 items-center gap-2">
              {group && (
                <Button size="sm" variant="secondary" onClick={() => setShowMembers((s) => !s)} aria-expanded={showMembers}>
                  <FiUsers size={14} /> {strings.membersLabel(chat.members.length)}
                </Button>
              )}
              {chat.member && (
                <IconButton tone="danger" aria-label={strings.deleteChatLabel} onClick={() => setHiding(true)}>
                  <FiTrash2 size={14} />
                </IconButton>
              )}
            </div>
          )}
        </div>

        {chat && group && showMembers && (
          <div className="space-y-3 border-b border-gray-100 px-5 py-4 dark:border-white/10">
            {chat.canManage && (
              <div>
                <FormLabel text={strings.renameLabel} htmlFor={nameId} optional />
                <div className="flex gap-2">
                  <Input id={nameId} value={name ?? chat.name ?? ''} maxLength={80} onChange={(e) => setName(e.target.value)} />
                  <Button
                    size="md"
                    variant="secondary"
                    disabled={busy || name === null || name.trim() === (chat.name ?? '')}
                    onClick={() => act(() => onRenameChat(chat.id, (name ?? '').trim()), () => setName(null))}
                  >
                    {strings.saveLabel}
                  </Button>
                </div>
              </div>
            )}
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-white/10 dark:border-white/10">
              {chat.members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                  <Avatar name={m.name} onClick={onAuthorClick ? () => onAuthorClick(m.id) : undefined} />
                  <span className="min-w-0 flex-1 truncate text-sm text-gray-800 dark:text-gray-100">{m.name}</span>
                  {chat.canManage && m.id !== currentUserId && (
                    <IconButton tone="danger" aria-label={`${strings.removeLabel} ${m.name}`} onClick={() => setRemoving(m)} disabled={busy}>
                      <FiUserMinus size={14} />
                    </IconButton>
                  )}
                </li>
              ))}
            </ul>
            {chat.member && (
              <div className="flex flex-wrap justify-between gap-2">
                <Button size="sm" variant="secondary" onClick={openAdd} disabled={busy}>
                  <FiUserPlus size={14} /> {strings.addPeopleLabel}
                </Button>
                <TextButton onClick={() => setLeaving(true)} disabled={busy}>
                  <FiLogOut size={12} /> {strings.leaveLabel}
                </TextButton>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3 px-5 py-4">
          {chat && !chat.member && <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-white/5 dark:text-gray-300">{strings.notMemberNote}</p>}
          {error && <p className="text-xs" style={{ color: 'var(--premium-red)' }}>{error}</p>}
          <ConversationThread
            key={chatId}
            fetchFn={fetchMessages}
            onSend={async (body, files) => {
              const message = await (files ? onSendChatMessage(chatId, body, files) : onSendChatMessage(chatId, body));
              // Somebody else's chat: writing in it made the caller a member, which the header shows after a new read.
              if (chat && !chat.member) setVersion((v) => v + 1);
              return message;
            }}
            getAttachmentUrl={getAttachmentUrl}
            onMarkRead={(lastMessageId) => onMarkChatRead(chatId, lastMessageId)}
            currentUserId={currentUserId}
            strings={threadStrings}
            pollIntervalMs={pollIntervalMs}
            pausePolling={pausePolling}
            onAuthorClick={onAuthorClick}
          />
        </div>
      </Card>

      {adding && chat && (
        <RecipientPickerModal
          people={adding}
          onClose={() => setAdding(null)}
          onContinue={(picked) => act(() => onAddMembers(chat.id, picked.map((p) => p.id)), () => setAdding(null))}
          labels={{ heading: strings.addPeopleTitle, cont: strings.addLabel, cancel: strings.cancelLabel, searchLabel: strings.peopleLabel, searchPlaceholder: strings.peopleSearchPlaceholder, empty: strings.noPeopleFound, selectedCount: strings.selectedCount }}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        icon={FiUserMinus}
        title={strings.removeConfirmTitle}
        message={strings.removeConfirmBody(removing?.name ?? '')}
        confirmLabel={strings.removeLabel}
        confirmDisabled={busy}
        onConfirm={() => chat && removing && act(() => onRemoveMember(chat.id, removing.id), () => setRemoving(null))}
        onClose={() => setRemoving(null)}
      />
      <ConfirmDialog
        open={leaving}
        icon={FiLogOut}
        title={strings.leaveConfirmTitle}
        message={strings.leaveConfirmBody}
        confirmLabel={strings.leaveLabel}
        confirmDisabled={busy}
        onConfirm={() => chat && act(() => onRemoveMember(chat.id, currentUserId ?? ''), onBack)}
        onClose={() => setLeaving(false)}
      />
      <ConfirmDialog
        open={hiding}
        icon={FiTrash2}
        title={strings.deleteChatConfirmTitle}
        message={strings.deleteChatConfirmBody}
        confirmLabel={strings.deleteChatLabel}
        confirmDisabled={busy}
        onConfirm={() => chat && act(() => onHideChat(chat.id), onBack)}
        onClose={() => setHiding(false)}
      />
    </div>
  );
}
