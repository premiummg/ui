import { describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SurveyForm } from './SurveyForm';
import { SurveyComposerModal } from './SurveyComposerModal';
import { SurveyResults } from './SurveyResults';
import { AnnouncementGate } from '../AnnouncementGate';
import { UiLangProvider } from '../../lib/i18n';
import type { SurveyQuestion, SurveyResultsData } from './types';

const QUESTIONS: SurveyQuestion[] = [
  { id: 'q1', position: 1, type: 'single', prompt: 'Which shift?', required: true, allow_other: true, options: ['Day', 'Night'] },
  { id: 'q2', position: 2, type: 'multiple', prompt: 'Which tools?', required: true, allow_other: false, options: ['Drill', 'Saw', 'Pump'] },
  { id: 'q3', position: 3, type: 'text', prompt: 'Anything else?', required: false, allow_other: false, options: [] },
];

describe('SurveyForm', () => {
  test('a required question left empty is said under it, and nothing is sent', async () => {
    const onSubmit = vi.fn();
    render(<SurveyForm questions={QUESTIONS} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send answers' }));
    expect(screen.getAllByText('Answer this question.')).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('one choice, several choices, "Other" with its text and a text answer are sent as the mailbox takes them', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SurveyForm questions={QUESTIONS} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Other' }));
    // "Other" without its text is not an answer yet.
    await userEvent.click(screen.getByRole('checkbox', { name: 'Pump' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Drill' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send answers' }));
    expect(screen.getByText('Write your answer for "Other".')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Your answer for "Other"'), 'Weekends');
    await userEvent.type(screen.getByRole('textbox', { name: /Anything else/ }), 'All good');
    await userEvent.click(screen.getByRole('button', { name: 'Send answers' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([
      { question_id: 'q1', choices: [], other_text: 'Weekends', text: null },
      { question_id: 'q2', choices: [0, 2], other_text: null, text: null },
      { question_id: 'q3', choices: [], other_text: null, text: 'All good' },
    ]));
  });

  test('starts from the answers given before and says "Save changes"; closed, it only shows them', () => {
    const mine = [{ question_id: 'q1', choices: [1], other_text: null, text: null }];
    const { rerender } = render(<SurveyForm questions={QUESTIONS} myAnswers={mine} onSubmit={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Night' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    rerender(<SurveyForm questions={QUESTIONS} myAnswers={mine} onSubmit={vi.fn()} closed />);
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Night' })).toBeDisabled();
    expect(screen.getByText(/This survey is closed/)).toBeInTheDocument();
  });

  test('speaks French under a French provider', () => {
    render(<UiLangProvider lang="fr"><SurveyForm questions={QUESTIONS} onSubmit={vi.fn()} /></UiLangProvider>);
    expect(screen.getByRole('button', { name: 'Envoyer les réponses' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Autre' })).toBeInTheDocument();
  });
});

describe('SurveyComposerModal', () => {
  test('Change beside "To" shows only with onChangeRecipients, and new people keep what was written', async () => {
    const onChange = vi.fn();
    const props = { onClose: vi.fn(), onSend: vi.fn(), today: '2026-12-08' };
    const { rerender } = render(<SurveyComposerModal {...props} recipientIds={['1']} recipientNames={['Ada']} />);
    expect(screen.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument();

    rerender(<SurveyComposerModal {...props} recipientIds={['1']} recipientNames={['Ada']} onChangeRecipients={onChange} />);
    await userEvent.type(screen.getByLabelText(/^Title/), 'Holiday shifts');
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(onChange).toHaveBeenCalledTimes(1);

    rerender(<SurveyComposerModal {...props} recipientIds={['1', '2']} recipientNames={['Ada', 'Grace']} onChangeRecipients={onChange} />);
    expect(screen.getByText('Grace')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Holiday shifts');
  });

  test('sends the questions as written: options trimmed and empty ones left out, text questions without options', async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(<SurveyComposerModal recipientIds={['1', '2']} recipientNames={['Ada', 'Grace']} onClose={vi.fn()} onSend={onSend} today="2026-12-08" />);
    await userEvent.type(screen.getByLabelText(/^Title/), 'Holiday shifts');
    await userEvent.type(screen.getByLabelText(/^Question/), 'Which shift?');
    await userEvent.type(screen.getByRole('textbox', { name: 'Option 1' }), ' Day ');
    await userEvent.type(screen.getByRole('textbox', { name: 'Option 2' }), 'Night');
    await userEvent.click(screen.getByRole('button', { name: 'Add an option' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add "Other" with its own answer' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add a question' }));
    const second = screen.getAllByRole('listitem').find((li) => within(li).queryByText('Question 2'))!;
    await userEvent.type(within(second).getByLabelText(/^Question/), 'Anything else?');
    await userEvent.selectOptions(within(second).getByLabelText('Type of answer'), 'text');
    await userEvent.click(within(second).getByRole('checkbox', { name: 'Required' }));

    await userEvent.click(screen.getByRole('button', { name: /Before using the app/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Send survey' }));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith({
      title: 'Holiday shifts',
      message: '',
      questions: [
        { type: 'single', prompt: 'Which shift?', required: true, allow_other: true, options: ['Day', 'Night'] },
        { type: 'text', prompt: 'Anything else?', required: false, allow_other: false, options: [] },
      ],
      blocking: true,
      closesOn: null,
    }));
  });

  test('a choice question needs 2 different options', async () => {
    const onSend = vi.fn();
    render(<SurveyComposerModal recipientIds={['1']} onClose={vi.fn()} onSend={onSend} />);
    await userEvent.type(screen.getByLabelText(/^Title/), 'T');
    await userEvent.type(screen.getByLabelText(/^Question/), 'Q?');
    await userEvent.type(screen.getByRole('textbox', { name: 'Option 1' }), 'Yes');
    await userEvent.type(screen.getByRole('textbox', { name: 'Option 2' }), 'yes');
    await userEvent.click(screen.getByRole('button', { name: 'Send survey' }));
    expect(screen.getByText('Question 1 repeats an option.')).toBeInTheDocument();
    expect(onSend).not.toHaveBeenCalled();
  });
});

const RESULTS: SurveyResultsData = {
  survey: {
    id: 's1', title: 'Shifts', message: '', created_at: '2026-12-08T15:00:00Z', closes_at: null, closed_at: null, closed: false,
    reminded_at: null, questions: QUESTIONS,
  },
  recipient_count: 3,
  answered_count: 2,
  totals: [
    { question_id: 'q1', answered: 2, options: [{ label: 'Day', count: 1 }, { label: 'Night', count: 0 }], other_count: 1 },
    { question_id: 'q2', answered: 2, options: [{ label: 'Drill', count: 1 }, { label: 'Saw', count: 0 }, { label: 'Pump', count: 2 }], other_count: 0 },
    { question_id: 'q3', answered: 1, options: [], other_count: 0 },
  ],
  people: [
    { user_id: 'u1', name: 'Wendy Worker', division: null, answered_at: '2026-12-08T18:00:00Z', updated_at: null,
      answers: [{ question_id: 'q1', choices: [0], other_text: null, text: null }, { question_id: 'q2', choices: [0, 2], other_text: null, text: null }, { question_id: 'q3', choices: [], other_text: null, text: 'All good' }] },
    { user_id: 'u2', name: 'Carl Coworker', division: null, answered_at: '2026-12-08T19:00:00Z', updated_at: null,
      answers: [{ question_id: 'q1', choices: [], other_text: 'Evenings', text: null }, { question_id: 'q2', choices: [2], other_text: null, text: null }] },
    { user_id: 'u3', name: 'Fred Foreman', division: null, answered_at: null, updated_at: null, answers: [] },
  ],
  pending: [{ user_id: 'u3', name: 'Fred Foreman' }],
};

describe('SurveyResults', () => {
  test('totals with their share, the "Other" and text answers, who is missing and each person\'s answers', () => {
    render(<SurveyResults data={RESULTS} />);
    expect(screen.getByText('2 of 3 answered', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getAllByText('2 · 100%')).toHaveLength(1);
    expect(screen.getByText('Evenings')).toBeInTheDocument();
    expect(screen.getByText('1 of 3 still to answer')).toBeInTheDocument();
    const row = screen.getByRole('row', { name: /Carl Coworker/ });
    expect(within(row).getByText('Other: Evenings')).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /Fred Foreman/ })).getByText('Not yet')).toBeInTheDocument();
  });

  test('Remind goes once: then it says it was sent today', async () => {
    const onRemind = vi.fn().mockResolvedValue(1);
    render(<SurveyResults data={RESULTS} onRemind={onRemind} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remind' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remind' })).toBeDisabled());
    expect(onRemind).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Reminded today/)).toBeInTheDocument();
  });

  test('already reminded today, or closed: no reminder to send', () => {
    const { rerender } = render(<SurveyResults data={{ ...RESULTS, survey: { ...RESULTS.survey, reminded_at: '2026-12-08T12:00:00' } }} onRemind={vi.fn()} today="2026-12-08" />);
    expect(screen.getByRole('button', { name: 'Remind' })).toBeDisabled();
    rerender(<SurveyResults data={{ ...RESULTS, survey: { ...RESULTS.survey, closed: true } }} onRemind={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Remind' })).not.toBeInTheDocument();
  });
});

describe('a blocking survey in AnnouncementGate', () => {
  const labels = {
    messageFrom: 'Message from', defaultSender: 'admin', queuePosition: (n: number) => `1 of ${n}`, replyLabel: 'Your reply',
    replyPlaceholder: '', replyRequiredError: '', sendError: 'Could not send', sending: 'Sending…', sendReply: 'Send reply', gotIt: 'Got it',
    needsReplyNotice: 'Needs a reply', confirmReadNotice: 'Confirm', waitingBehind: () => '',
  };

  test('is answered in the gate, not with "Got it"', async () => {
    const onAnswerSurvey = vi.fn().mockResolvedValue(undefined);
    const onRespond = vi.fn();
    const item = { id: 's1', title: 'Shifts', message: 'Tell us', requires_reply: false, survey: { questions: [QUESTIONS[0]], my_answers: null } };
    render(<AnnouncementGate queue={[item]} onRespond={onRespond} onAnswerSurvey={onAnswerSurvey} labels={labels} />);
    expect(screen.queryByRole('button', { name: 'Got it' })).not.toBeInTheDocument();
    expect(screen.getByText('Answer this survey to carry on.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Day' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send answers' }));
    await waitFor(() => expect(onAnswerSurvey).toHaveBeenCalledWith('s1', [{ question_id: 'q1', choices: [0], other_text: null, text: null }]));
    expect(onRespond).not.toHaveBeenCalled();
  });
});

describe('the Excel rows', () => {
  test('one row per person, empty when not answered, one column per question', async () => {
    const { surveyXlsxRows } = await import('./surveyXlsx');
    const rows = surveyXlsxRows(RESULTS);
    expect(rows[0]).toEqual(['Name', 'Division', 'Answered', '1. Which shift?', '2. Which tools?', '3. Anything else?']);
    expect(rows[2]).toEqual(['Carl Coworker', '', expect.stringMatching(/^2026-12-08 \d\d:00$/), 'Other: Evenings', 'Pump', '']);
    expect(rows[3]).toEqual(['Fred Foreman', '', '', '', '', '']);
    expect(surveyXlsxRows(RESULTS, 'fr')[0].slice(0, 3)).toEqual(['Nom', 'Division', 'Répondu le']);
  });
});
