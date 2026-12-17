import { useId, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { Avatar } from '../ConversationThread/avatar';
import { Button } from '../Button';
import { Card } from '../Card';
import { FilterLabel } from '../FilterLabel';
import { matchesSearch } from '../../lib/searchText';
import { chatTitle, type ChatSummary, type ChatsStrings } from './types';

// Today: the time. Before: the date.
function when(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// The line under a chat's name: the last thing said, and by whom when it is not obvious.
function preview(chat: ChatSummary, currentUserId: string | undefined, strings: ChatsStrings): string {
  const last = chat.lastMessage;
  if (!last) return strings.noMessagesYet;
  if (last.systemText) return last.systemText;
  if (last.authorId === currentUserId) return `${strings.youPrefix} ${last.body}`;
  return chat.direct ? last.body : `${last.authorName ?? '?'}: ${last.body}`;
}

// One chat in a list: its name, the last thing said, when, and a dot when there is something new.
export function ChatRow({ chat, onOpen, currentUserId, strings, unreadMarkLabel }: {
  chat: ChatSummary;
  onOpen: () => void;
  currentUserId: string | undefined;
  strings: ChatsStrings;
  unreadMarkLabel?: string;
}) {
  const title = chatTitle(chat, currentUserId);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
    >
      <Avatar name={title} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-sm text-gray-900 dark:text-gray-100 ${chat.unread ? 'font-semibold' : 'font-medium'}`}>{title}</span>
        <span className={`block truncate text-xs ${chat.unread ? 'text-gray-700 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}`}>
          {preview(chat, currentUserId, strings)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-xs text-gray-500 dark:text-gray-400">{when(chat.lastMessageAt)}</span>
        <span
          className={`h-2 w-2 rounded-full ${chat.unread ? 'bg-(--premium-red)' : 'bg-transparent'}`}
          {...(chat.unread ? { role: 'img', 'aria-label': unreadMarkLabel ?? 'Unread', title: unreadMarkLabel ?? 'Unread' } : { 'aria-hidden': true })}
        />
      </span>
    </button>
  );
}

export interface ChatListProps {
  chats: ChatSummary[];
  loading: boolean;
  more: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onOpen: (chatId: string) => void;
  currentUserId: string | undefined;
  strings: ChatsStrings;
  // What an empty list says (your chats, or other people's).
  emptyLabel: string;
  // Name of the dot beside a chat with something new in it.
  unreadMarkLabel?: string;
}

// The chats, the one with the latest message first. No status: only whether there is something new.
export function ChatList({ chats, loading, more, loadingMore, onLoadMore, onOpen, currentUserId, strings, emptyLabel, unreadMarkLabel }: ChatListProps) {
  const [query, setQuery] = useState('');
  const searchId = useId();
  const q = query.trim();
  const visible = q ? chats.filter((c) => matchesSearch(q, `${chatTitle(c, currentUserId)} ${c.members.map((m) => m.name).join(' ')}`)) : chats;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 dark:border-white/10 dark:bg-black/40">
        <FilterLabel text={strings.searchLabel} htmlFor={searchId} />
        <div className="relative">
          <FiSearch size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
          <input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={strings.searchPlaceholder} className="input-field pl-8" />
        </div>
      </div>

      {!chats.length ? (
        <Card padding className="py-10 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">{loading ? strings.loadingLabel : emptyLabel}</p>
        </Card>
      ) : !visible.length ? (
        <Card padding className="py-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">{strings.noResultsLabel}</p>
        </Card>
      ) : (
        <>
          <Card padding={false} className="divide-y divide-gray-100 overflow-hidden dark:divide-white/10">
            {visible.map((chat) => (
              <ChatRow key={chat.id} chat={chat} onOpen={() => onOpen(chat.id)} currentUserId={currentUserId} strings={strings} unreadMarkLabel={unreadMarkLabel} />
            ))}
          </Card>
          {more && (
            <div className="flex justify-center pt-1">
              <Button size="sm" variant="secondary" onClick={onLoadMore} disabled={loadingMore}>
                {strings.loadMoreLabel}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
