import type { ChatMessage } from '../ConversationThread/types';
import type { RecipientPerson } from '../RecipientPickerModal/RecipientPickerModal';

// Chats: talking with one person or a group, without a title, a reply to ask for or a status. Each app maps its own
// API into these shapes (see each app's chat adapter), the same way it does for broadcasts.

export interface ChatMember {
  id: string;
  name: string;
}

export interface ChatSummary {
  id: string;
  // The group's name. Without one a chat is called by its people.
  name: string | null;
  // A one to one chat: no name, no members to change.
  direct: boolean;
  createdBy: string;
  members: ChatMember[];
  // The last thing in it, for the list: a message, or a line the chat wrote on its own (systemText).
  lastMessage: { authorId: string; authorName: string | null; body: string; systemText?: string | null; createdAt: string } | null;
  lastMessageAt: string;
  unread: boolean;
  // false: somebody else's chat, read by an admin who may read every chat. Writing in it makes them a member.
  member: boolean;
  // Renames the group and removes people (who started it, or a manager in it).
  canManage: boolean;
  cursor?: string;
}

export interface ChatDetail extends ChatSummary {
  messages: ChatMessage[];
}

export interface ChatPage {
  items: ChatSummary[];
  more: boolean;
}

export interface NewChatFields {
  memberIds: string[];
  // Only with two people or more.
  name: string;
  body: string;
  files?: File[];
}

export interface ChatsStrings {
  chatsTabLabel: string;
  // Only needed with fetchOtherChats.
  otherChatsTabLabel?: string;
  newChatLabel: string;
  noChatsYet: string;
  // The chats split into the ones the caller started (Sent) and the ones somebody else started (Received).
  noSentChatsYet?: string;
  noReceivedChatsYet?: string;
  noOtherChatsYet?: string;
  searchLabel: string;
  searchPlaceholder: string;
  noResultsLabel: string;
  loadMoreLabel: string;
  loadingLabel: string;
  // "You: see you there" in the list.
  youPrefix: string;
  // The list's line for a chat with no message yet.
  noMessagesYet: string;

  // Starting a chat.
  newChatTitle: string;
  peopleLabel: string;
  peopleSearchPlaceholder: string;
  noPeopleFound: string;
  selectedCount: (n: number) => string;
  groupNameLabel: string;
  groupNameHint: string;
  firstMessageLabel: string;
  firstMessagePlaceholder: string;
  cancelLabel: string;
  startChatLabel: string;
  startError: string;

  // One chat.
  backToChatsLabel: string;
  notFoundLabel: string;
  membersLabel: (n: number) => string;
  addPeopleLabel: string;
  addPeopleTitle: string;
  addLabel: string;
  removeLabel: string;
  removeConfirmTitle: string;
  removeConfirmBody: (name: string) => string;
  leaveLabel: string;
  leaveConfirmTitle: string;
  leaveConfirmBody: string;
  renameLabel: string;
  saveLabel: string;
  deleteChatLabel: string;
  deleteChatConfirmTitle: string;
  deleteChatConfirmBody: string;
  // Over somebody else's chat, for an admin who may read every chat.
  notMemberNote: string;
  actionError: string;
}

export interface ChatsProps {
  // The caller's chats, the latest first; `before` is the cursor of the last one already shown.
  fetchChats: (before?: string) => Promise<ChatPage>;
  // Everybody else's chats, for an admin who may read every chat. Omit and that tab is not there.
  fetchOtherChats?: (before?: string) => Promise<ChatPage>;
  fetchChat: (chatId: string) => Promise<ChatDetail | null>;
  // Who the caller may start a chat with or add to one.
  fetchPeople: () => Promise<RecipientPerson[]>;
  onCreateChat: (fields: NewChatFields) => Promise<{ id: string }>;
  onSendChatMessage: (chatId: string, body: string, files?: File[]) => Promise<ChatMessage>;
  onMarkChatRead: (chatId: string, lastMessageId?: string) => Promise<void>;
  onAddMembers: (chatId: string, memberIds: string[]) => Promise<void>;
  onRemoveMember: (chatId: string, memberId: string) => Promise<void>;
  onRenameChat: (chatId: string, name: string) => Promise<void>;
  // Takes it off the caller's list until somebody writes again.
  onHideChat: (chatId: string) => Promise<void>;
  strings: ChatsStrings;
}

// The name a chat goes by: its own, or its people other than the caller.
export function chatTitle(chat: Pick<ChatSummary, 'name' | 'members'>, currentUserId: string | undefined): string {
  if (chat.name) return chat.name;
  const others = chat.members.filter((m) => m.id !== currentUserId).map((m) => m.name);
  return (others.length ? others : chat.members.map((m) => m.name)).join(', ');
}
