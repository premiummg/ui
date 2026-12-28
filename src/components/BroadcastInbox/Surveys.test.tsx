import { afterEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BroadcastInbox, forgetInboxView } from './BroadcastInbox';
import { baseProps, broadcast, strings } from './testFixtures';
import type { ChatsProps, ChatsStrings } from '../Chats/types';

afterEach(() => forgetInboxView());

const chatStrings: ChatsStrings = {
  chatsTabLabel: 'Chats',
  newChatLabel: 'New chat',
  noChatsYet: 'No chats yet.',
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

function chatsProps(over: Partial<ChatsProps> = {}): ChatsProps {
  return {
    fetchChats: vi.fn(async () => ({ items: [], more: false })),
    fetchChat: vi.fn(),
    fetchPeople: vi.fn(async () => []),
    onCreateChat: vi.fn(),
    onSendChatMessage: vi.fn(),
    onMarkChatRead: vi.fn(),
    onAddMembers: vi.fn(),
    onRemoveMember: vi.fn(),
    onRenameChat: vi.fn(),
    onHideChat: vi.fn(),
    strings: chatStrings,
    ...over,
  };
}

const inboxStrings = { ...strings, announcementsTabLabel: 'Announcements', surveysTabLabel: 'Surveys', otherSentTabLabel: 'Other sent' };

describe('Surveys, out of Announcements', () => {
  test('a survey never shows in Sent, Received, Other sent or Unread - only in Surveys', async () => {
    const message = broadcast({ id: 'm1', title: 'Safety notice', createdBy: 'admin-1' });
    const survey = broadcast({ id: 's1', title: 'Boot sizes', createdBy: 'admin-1', kind: 'survey', unread: true });
    const receivedSurvey = broadcast({ id: 's2', title: 'Christmas party', createdBy: 'admin-2', kind: 'survey', unread: true });
    render(
      <BroadcastInbox
        {...baseProps}
        strings={inboxStrings}
        chats={chatsProps()}
        fetchSent={async () => [message, survey]}
        fetchReceived={async () => [receivedSurvey]}
        currentUserId="admin-1"
        canSendMessages
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: /^Announcements/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Sent$/ }));
    expect(await screen.findByText('Safety notice')).toBeInTheDocument();
    expect(screen.queryByText('Boot sizes')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Unread/ }));
    expect(screen.queryByText('Boot sizes')).not.toBeInTheDocument();
    expect(screen.queryByText('Christmas party')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Surveys/ }));
    expect(await screen.findByText('Christmas party')).toBeInTheDocument();
    expect(screen.queryByText('Safety notice')).not.toBeInTheDocument();
  });

  test('Surveys has its own Sent and Received, and a tab of its own carrying what is unread', async () => {
    const sentSurvey = broadcast({ id: 's1', title: 'Boot sizes', createdBy: 'admin-1', kind: 'survey' });
    const receivedSurvey = broadcast({ id: 's2', title: 'Christmas party', createdBy: 'admin-2', kind: 'survey', unread: true });
    render(
      <BroadcastInbox
        {...baseProps}
        strings={inboxStrings}
        chats={chatsProps()}
        fetchSent={async () => [sentSurvey]}
        fetchReceived={async () => [receivedSurvey]}
        currentUserId="admin-1"
        canSendMessages
      />,
    );

    expect(await screen.findByRole('button', { name: /^Surveys 1$/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Surveys/ }));
    expect(await screen.findByText('Christmas party')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Sent$/ }));
    expect(await screen.findByText('Boot sizes')).toBeInTheDocument();
  });

  test('Surveys\' Other sent lists what another division sent, with its own division filter', async () => {
    const theirSurvey = broadcast({ id: 's1', title: 'Boot sizes', createdBy: 'admin-2', senderName: 'Another Admin', kind: 'survey', senderDivision: 'Drywall' });
    render(
      <BroadcastInbox
        {...baseProps}
        strings={inboxStrings}
        chats={chatsProps()}
        fetchSent={async () => []}
        fetchDivisionSent={async () => [theirSurvey]}
        currentUserId="admin-1"
        canSendMessages
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: /^Surveys/ }));
    await userEvent.click(await screen.findByRole('button', { name: /^Other sent/ }));
    expect(await screen.findByText('Boot sizes')).toBeInTheDocument();
    expect(screen.getByLabelText('Division')).toBeInTheDocument();
  });

  test('opening a survey goes straight to it; opening a message still opens the conversation', async () => {
    const onOpen = vi.fn();
    const onSurveyClick = vi.fn();
    const message = broadcast({ id: 'm1', title: 'Safety notice', createdBy: 'admin-1' });
    const survey = broadcast({ id: 's1', title: 'Boot sizes', createdBy: 'admin-1', kind: 'survey', contextLink: { label: 'See the results', onClick: onSurveyClick } });
    render(
      <BroadcastInbox
        {...baseProps}
        strings={inboxStrings}
        chats={chatsProps()}
        onOpen={onOpen}
        fetchSent={async () => [message, survey]}
        currentUserId="admin-1"
        canSendMessages
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: /^Announcements/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Sent$/ }));
    await userEvent.click(await screen.findByText('Safety notice'));
    expect(onOpen).toHaveBeenCalledWith('m1');
    onOpen.mockClear();

    await userEvent.click(screen.getByRole('button', { name: /^Surveys/ }));
    await userEvent.click(await screen.findByRole('button', { name: /^Sent$/ }));
    await userEvent.click(await screen.findByText('Boot sizes'));
    expect(onSurveyClick).toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
  });
});
