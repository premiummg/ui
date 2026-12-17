import { afterEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessagesScreen } from '../BroadcastInbox/MessagesScreen';
import { forgetInboxView } from '../BroadcastInbox/BroadcastInbox';
import { baseProps, broadcast } from '../BroadcastInbox/testFixtures';
import { StatusPill } from '../BroadcastInbox/broadcastParts';
import { strings as inboxStrings } from '../BroadcastInbox/testFixtures';
import type { ChatDetail, ChatSummary, ChatsProps, ChatsStrings } from './types';

const chatStrings: ChatsStrings = {
  chatsTabLabel: 'Chats',
  otherChatsTabLabel: 'Other chats',
  newChatLabel: 'New chat',
  noChatsYet: 'No chats yet.',
  noOtherChatsYet: 'Nobody else has chats.',
  searchLabel: 'Search chats',
  searchPlaceholder: 'Name…',
  noResultsLabel: 'No chat matches.',
  loadMoreLabel: 'Load more',
  loadingLabel: 'Loading…',
  youPrefix: 'You:',
  noMessagesYet: 'No messages yet',
  newChatTitle: 'New chat',
  peopleLabel: 'People',
  peopleSearchPlaceholder: 'Search people',
  noPeopleFound: 'Nobody found',
  selectedCount: (n) => `${n} selected`,
  groupNameLabel: 'Group name',
  groupNameHint: 'Crew, project…',
  firstMessageLabel: 'Message',
  firstMessagePlaceholder: 'Write…',
  cancelLabel: 'Cancel',
  startChatLabel: 'Send',
  startError: 'Could not start the chat.',
  backToChatsLabel: 'Back to messages',
  notFoundLabel: 'This chat is no longer available.',
  membersLabel: (n) => `${n} people`,
  addPeopleLabel: 'Add people',
  addPeopleTitle: 'Add people',
  addLabel: 'Add',
  removeLabel: 'Remove',
  removeConfirmTitle: 'Remove from the chat?',
  removeConfirmBody: (name) => `${name} will no longer see this chat.`,
  leaveLabel: 'Leave',
  leaveConfirmTitle: 'Leave the chat?',
  leaveConfirmBody: 'You will no longer see it.',
  renameLabel: 'Group name',
  saveLabel: 'Save',
  deleteChatLabel: 'Delete chat',
  deleteChatConfirmTitle: 'Delete this chat?',
  deleteChatConfirmBody: 'It leaves your list until somebody writes again.',
  notMemberNote: 'You are not in this chat. Writing in it adds you.',
  actionError: 'That did not work.',
};

const summary = (over: Partial<ChatSummary> = {}): ChatSummary => ({
  id: 'c1',
  name: null,
  direct: true,
  createdBy: 'u2',
  members: [{ id: 'u1', name: 'Me Myself' }, { id: 'u2', name: 'Juan Perez' }],
  lastMessage: { authorId: 'u2', authorName: 'Juan Perez', body: 'see you there', createdAt: '2026-12-17T15:00:00Z' },
  lastMessageAt: '2026-12-17T15:00:00Z',
  unread: true,
  member: true,
  canManage: false,
  ...over,
});

function chatsProps(over: Partial<ChatsProps> = {}): ChatsProps {
  return {
    fetchChats: vi.fn(async () => ({ items: [summary()], more: false })),
    fetchChat: vi.fn(async (): Promise<ChatDetail> => ({ ...summary(), messages: [] })),
    fetchPeople: vi.fn(async () => [{ id: 'u2', name: 'Juan Perez' }, { id: 'u3', name: 'Ana Lopez' }]),
    onCreateChat: vi.fn(async () => ({ id: 'c9' })),
    onSendChatMessage: vi.fn(async () => ({ id: 'm1', authorId: 'u1', authorName: 'Me', body: 'x', createdAt: new Date().toISOString() })),
    onMarkChatRead: vi.fn(async () => {}),
    onAddMembers: vi.fn(async () => {}),
    onRemoveMember: vi.fn(async () => {}),
    onRenameChat: vi.fn(async () => {}),
    onHideChat: vi.fn(async () => {}),
    strings: chatStrings,
    ...over,
  };
}

const screenProps = { title: 'Messages', backLabel: 'Dashboard', onBack: () => {}, onOpen: () => {}, onBackToList: () => {} };

afterEach(() => forgetInboxView());

describe('the Chats tab', () => {
  test('comes first and opens by default, with the unread ones counted on it', async () => {
    render(<MessagesScreen {...baseProps} {...screenProps} chats={chatsProps()} currentUserId="u1" canSendMessages={false} />);
    await waitFor(() => expect(screen.getByText('Juan Perez')).toBeInTheDocument());
    expect(screen.getByText('see you there')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Chats 1/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('says what the caller wrote last as theirs, and a group says who wrote', async () => {
    const chats = chatsProps({
      fetchChats: vi.fn(async () => ({
        items: [
          summary({ id: 'c1', lastMessage: { authorId: 'u1', authorName: 'Me Myself', body: 'on my way', createdAt: '2026-12-17T15:00:00Z' }, unread: false }),
          summary({ id: 'c2', direct: false, name: 'Glengrove crew', members: [{ id: 'u1', name: 'Me' }, { id: 'u2', name: 'Juan Perez' }, { id: 'u3', name: 'Ana Lopez' }], lastMessage: { authorId: 'u3', authorName: 'Ana Lopez', body: 'done', createdAt: '2026-12-17T14:00:00Z' } }),
        ],
        more: false,
      })),
    });
    render(<MessagesScreen {...baseProps} {...screenProps} chats={chats} currentUserId="u1" canSendMessages={false} />);
    await waitFor(() => expect(screen.getByText('You: on my way')).toBeInTheDocument());
    expect(screen.getByText('Glengrove crew')).toBeInTheDocument();
    expect(screen.getByText('Ana Lopez: done')).toBeInTheDocument();
  });

  test('opening a chat goes to its screen', async () => {
    const onOpenChat = vi.fn();
    render(<MessagesScreen {...baseProps} {...screenProps} onOpenChat={onOpenChat} chats={chatsProps()} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(await screen.findByText('Juan Perez'));
    expect(onOpenChat).toHaveBeenCalledWith('c1');
  });

  test('Other chats is there only with its fetcher', async () => {
    const { unmount } = render(<MessagesScreen {...baseProps} {...screenProps} chats={chatsProps()} currentUserId="u1" canSendMessages={false} />);
    expect(screen.queryByRole('button', { name: 'Other chats' })).not.toBeInTheDocument();
    unmount();
    render(<MessagesScreen {...baseProps} {...screenProps} chats={chatsProps({ fetchOtherChats: vi.fn(async () => ({ items: [], more: false })) })} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Other chats' }));
    expect(await screen.findByText('Nobody else has chats.')).toBeInTheDocument();
  });
});

describe('Sent and Received, Announcements and Unread', () => {
  const mine = summary({ id: 'c2', createdBy: 'u1', members: [{ id: 'u1', name: 'Me Myself' }, { id: 'u3', name: 'Ana Lopez' }], lastMessage: { authorId: 'u1', authorName: 'Me Myself', body: 'on my way', createdAt: '2026-12-17T16:00:00Z' }, lastMessageAt: '2026-12-17T16:00:00Z', unread: false });
  const twoChats = () => chatsProps({ fetchChats: vi.fn(async () => ({ items: [mine, summary()], more: false })) });

  test('Chats starts on Received: the chats somebody else started; Sent has the ones the caller started', async () => {
    render(<MessagesScreen {...baseProps} {...screenProps} chats={twoChats()} currentUserId="u1" canSendMessages={false} />);
    await waitFor(() => expect(screen.getByText('Juan Perez')).toBeInTheDocument());
    expect(screen.queryByText('Ana Lopez')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Received 1' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Sent' }));
    expect(screen.getByText('Ana Lopez')).toBeInTheDocument();
    expect(screen.queryByText('Juan Perez')).not.toBeInTheDocument();
  });

  test('a chat just started leaves the list on Sent', async () => {
    render(<MessagesScreen {...baseProps} {...screenProps} onOpenChat={() => {}} chats={twoChats()} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(screen.getByRole('button', { name: /New chat/ }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(await within(dialog).findByLabelText(/Juan Perez/));
    await userEvent.type(within(dialog).getByLabelText(/^Message/), 'hello');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sent' })).toHaveAttribute('aria-pressed', 'true'));
  });

  test('Announcements holds Sent and Received for whoever sends them, only Received for the others', async () => {
    const received = broadcast({ id: 'b1', title: 'Safety meeting', unread: true });
    const sent = broadcast({ id: 'b2', title: 'Hours due Friday', createdBy: 'u1' });
    const { unmount } = render(<MessagesScreen {...baseProps} {...screenProps} fetchReceived={async () => [received]} fetchSent={async () => [sent]} canSendMessages chats={twoChats()} currentUserId="u1" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Announcements 1' }));
    expect(await screen.findByText('Safety meeting')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sent' }));
    expect(await screen.findByText('Hours due Friday')).toBeInTheDocument();
    expect(screen.queryByText('Safety meeting')).not.toBeInTheDocument();
    unmount();
    forgetInboxView();
    render(<MessagesScreen {...baseProps} {...screenProps} fetchReceived={async () => [received]} chats={twoChats()} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Announcements 1' }));
    expect(await screen.findByText('Safety meeting')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sent' })).not.toBeInTheDocument();
  });

  test('Unread has the unread chats and announcements together, the newest first', async () => {
    const older = broadcast({ id: 'b1', title: 'Safety meeting', unread: true, createdAt: '2026-12-17T10:00:00Z' });
    const newer = broadcast({ id: 'b2', title: 'Road closed', unread: true, createdAt: '2026-12-17T18:00:00Z' });
    render(<MessagesScreen {...baseProps} {...screenProps} fetchReceived={async () => [newer, older]} chats={twoChats()} currentUserId="u1" canSendMessages={false} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Unread (3)' })).toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Unread (3)' }));
    await waitFor(() => expect(screen.getByText('Safety meeting')).toBeInTheDocument());
    const order = ['Road closed', 'Juan Perez', 'Safety meeting'].map((t) => screen.getByText(t));
    expect(order[0].compareDocumentPosition(order[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(order[1].compareDocumentPosition(order[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The chat read already is not there.
    expect(screen.queryByText('Ana Lopez')).not.toBeInTheDocument();
  });
});

describe('a new chat', () => {
  test('one person: no group name; the message goes and the chat opens', async () => {
    const chats = chatsProps();
    const onOpenChat = vi.fn();
    render(<MessagesScreen {...baseProps} {...screenProps} onOpenChat={onOpenChat} chats={chats} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(screen.getByRole('button', { name: /New chat/ }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(await within(dialog).findByLabelText(/Juan Perez/));
    expect(within(dialog).queryByLabelText(/Group name/)).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText(/^Message/), 'hello');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }));
    expect(chats.onCreateChat).toHaveBeenCalledWith({ memberIds: ['u2'], name: '', body: 'hello' });
    await waitFor(() => expect(onOpenChat).toHaveBeenCalledWith('c9'));
  });

  test('two people or more: a group, which may get a name', async () => {
    const chats = chatsProps();
    render(<MessagesScreen {...baseProps} {...screenProps} onOpenChat={() => {}} chats={chats} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(screen.getByRole('button', { name: /New chat/ }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(await within(dialog).findByLabelText(/Juan Perez/));
    await userEvent.click(within(dialog).getByLabelText(/Ana Lopez/));
    await userEvent.type(within(dialog).getByLabelText(/Group name/), 'Crew');
    await userEvent.type(within(dialog).getByLabelText(/^Message/), 'tomorrow 7am');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }));
    expect(chats.onCreateChat).toHaveBeenCalledWith({ memberIds: ['u2', 'u3'], name: 'Crew', body: 'tomorrow 7am' });
  });
});

describe('one chat', () => {
  const group = (over: Partial<ChatDetail> = {}): ChatDetail => ({
    ...summary({ direct: false, name: 'Crew', canManage: true, members: [{ id: 'u1', name: 'Me Myself' }, { id: 'u2', name: 'Juan Perez' }, { id: 'u3', name: 'Ana Lopez' }] }),
    messages: [
      { id: 'm1', authorId: 'u2', authorName: 'Juan Perez', body: 'hi all', createdAt: '2026-12-17T15:00:00Z' },
      { id: 'm2', authorId: 'u1', authorName: 'Me', body: '', systemText: 'Me added Ana Lopez', createdAt: '2026-12-17T15:01:00Z' },
    ],
    ...over,
  });

  test('shows the conversation with its lines, and marks it read', async () => {
    // jsdom has no window focus: a thread only marks itself read while it is being looked at.
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    const chats = chatsProps({ fetchChat: vi.fn(async () => group()) });
    render(<MessagesScreen {...baseProps} {...screenProps} chatId="c1" chats={chats} currentUserId="u1" canSendMessages={false} />);
    expect(await screen.findByRole('heading', { name: 'Crew' })).toBeInTheDocument();
    expect(screen.getByText('hi all')).toBeInTheDocument();
    expect(screen.getByText('Me added Ana Lopez')).toBeInTheDocument();
    await waitFor(() => expect(chats.onMarkChatRead).toHaveBeenCalledWith('c1', 'm2'));
  });

  test('who manages it removes people after confirming', async () => {
    const chats = chatsProps({ fetchChat: vi.fn(async () => group()) });
    render(<MessagesScreen {...baseProps} {...screenProps} chatId="c1" chats={chats} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(await screen.findByRole('button', { name: /3 people/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Ana Lopez' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(chats.onRemoveMember).toHaveBeenCalledWith('c1', 'u3');
  });

  test('somebody else cannot remove people, only leave', async () => {
    const chats = chatsProps({ fetchChat: vi.fn(async () => group({ canManage: false })) });
    const onBack = vi.fn();
    render(<MessagesScreen {...baseProps} {...screenProps} onBackToList={onBack} chatId="c1" chats={chats} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(await screen.findByRole('button', { name: /3 people/ }));
    expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Group name/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Leave/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leave' }));
    expect(chats.onRemoveMember).toHaveBeenCalledWith('c1', 'u1');
    await waitFor(() => expect(onBack).toHaveBeenCalled());
  });

  test('deleting it hides it and goes back to the list', async () => {
    const chats = chatsProps();
    const onBack = vi.fn();
    render(<MessagesScreen {...baseProps} {...screenProps} onBackToList={onBack} chatId="c1" chats={chats} currentUserId="u1" canSendMessages={false} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete chat' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete chat' }));
    expect(chats.onHideChat).toHaveBeenCalledWith('c1');
    await waitFor(() => expect(onBack).toHaveBeenCalled());
  });

  test('somebody else\'s chat, read by an admin, says so and cannot be deleted', async () => {
    const chats = chatsProps({ fetchChat: vi.fn(async () => ({ ...summary({ member: false }), messages: [] })) });
    render(<MessagesScreen {...baseProps} {...screenProps} chatId="c1" chats={chats} currentUserId="u9" canSendMessages={false} />);
    expect(await screen.findByText(chatStrings.notMemberNote)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete chat' })).not.toBeInTheDocument();
  });
});

describe('status labels', () => {
  test('only a message that asks for a reply carries one', () => {
    const asks = broadcast({ id: 'b1', requiresReply: true });
    const plain = broadcast({ id: 'b2', requiresReply: false });
    const { container, rerender } = render(<StatusPill broadcast={asks} side="received" currentUserId="u1" strings={inboxStrings} />);
    expect(container).not.toBeEmptyDOMElement();
    rerender(<StatusPill broadcast={plain} side="received" currentUserId="u1" strings={inboxStrings} />);
    expect(container).toBeEmptyDOMElement();
  });
});
