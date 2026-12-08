import { useId, useState, type FormEvent } from 'react';
import { FiArrowDown, FiArrowUp, FiTrash2, FiX } from 'react-icons/fi';
import { Modal } from '../Modal';
import { FormLabel } from '../FormLabel';
import { Avatar } from '../Avatar';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { Select } from '../Select';
import { Checkbox } from '../Checkbox';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { DashedAddButton } from '../DashedAddButton';
import { DatePicker } from '../DatePicker';
import { FieldError } from '../FieldError';
import { useToast } from '../Toaster';
import { RecipientsLabel } from '../SendMessageModal/SendMessageModal';
import { useUiText } from '../../lib/i18n';
import { SURVEY_TEXT, type SurveyText } from './text';
import { SURVEY_LIMITS, type SurveyDraftQuestion, type SurveyQuestionType } from './types';

export interface SurveyFields {
  title: string;
  message: string;
  questions: SurveyDraftQuestion[];
  // true: the app is held until they answer. false: it waits in their Messages.
  blocking: boolean;
  // A day (YYYY-MM-DD) the survey closes at 23:59, or null to close it by hand.
  closesOn: string | null;
}

export interface SurveyComposerModalProps {
  recipientIds: string[];
  // Shown in the "To" field, one per line; omit to show a count.
  recipientNames?: string[];
  onClose: () => void;
  // Resolves once the survey is sent; rejects with an Error whose message shows as is.
  onSend: (fields: SurveyFields) => Promise<void>;
  onSent?: () => void;
  // Shows a Change button beside "To": the caller opens the list of people over this modal (which keeps what was
  // written) and passes the new recipientIds and recipientNames when the sender continues.
  onChangeRecipients?: () => void;
  // Today where the sender is (YYYY-MM-DD): the first day the deadline can be. Defaults to the device's today.
  today?: string;
  labels?: Partial<SurveyText>;
}

const blankQuestion = (): SurveyDraftQuestion => ({ type: 'single', prompt: '', required: true, allow_other: false, options: ['', ''] });

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function ModeOption({ selected, onSelect, title, description }: { selected: boolean; onSelect: () => void; title: string; description: string }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full flex items-start gap-2.5 text-left px-3 py-2.5 rounded-xl border transition ${
        selected ? 'border-(--premium-red) bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5'
      }`}
    >
      <span className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center ${selected ? 'border-(--premium-red)' : 'border-gray-300 dark:border-white/30'}`}>
        {selected && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--premium-red)' }} />}
      </span>
      <span>
        <span className="block text-sm font-medium text-gray-800 dark:text-gray-100">{title}</span>
        <span className="block text-xs text-gray-500 dark:text-gray-400">{description}</span>
      </span>
    </button>
  );
}

// What is wrong with the survey before it goes, or null: a title, the text of each question, and 2 or more
// different options for a choice question.
export function surveyProblem(title: string, questions: SurveyDraftQuestion[], t: SurveyText): string | null {
  if (!title.trim()) return t.titleRequired;
  for (const [i, q] of questions.entries()) {
    if (!q.prompt.trim()) return t.questionRequired(i + 1);
    if (q.type === 'text') continue;
    const options = q.options.map((o) => o.trim()).filter(Boolean);
    if (options.length < 2) return t.optionsRequired(i + 1);
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return t.optionsRepeated(i + 1);
  }
  return null;
}

// Writes a survey for the people already picked: a title, an optional message, 1 to 10 questions (one choice,
// several choices or a short text, each required or not, a choice question with an optional "Other"), whether it holds
// the app until answered, and an optional day it closes. The questions cannot change once it is sent.
export function SurveyComposerModal({ recipientIds, recipientNames, onClose, onSend, onSent, onChangeRecipients, today, labels }: SurveyComposerModalProps) {
  const t: SurveyText = { ...useUiText(SURVEY_TEXT), ...labels };
  const { toast } = useToast();
  const id = useId();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [questions, setQuestions] = useState<SurveyDraftQuestion[]>([blankQuestion()]);
  const [blocking, setBlocking] = useState(false);
  const [closesOn, setClosesOn] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const recipientLabel = recipientNames?.length ? recipientNames.join(', ') : t.recipientCount(recipientIds.length);
  const firstDay = today ?? localToday();

  const update = (i: number, next: Partial<SurveyDraftQuestion>) =>
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...next } : q)));
  const move = (i: number, by: number) =>
    setQuestions((qs) => {
      const next = [...qs];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = surveyProblem(title, questions, t);
    if (problem) return setError(problem);
    setError('');
    setSending(true);
    try {
      await onSend({
        title: title.trim(),
        message: message.trim(),
        questions: questions.map((q) => ({
          type: q.type,
          prompt: q.prompt.trim(),
          required: q.required,
          allow_other: q.type !== 'text' && q.allow_other,
          options: q.type === 'text' ? [] : q.options.map((o) => o.trim()).filter(Boolean),
        })),
        blocking,
        closesOn: closesOn || null,
      });
      toast(t.sentToast(recipientLabel), 'success');
      onSent?.();
      onClose();
    } catch (err: any) {
      setError(err?.message || t.composeError);
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal onClose={onClose} title={t.heading} maxWidth="max-w-2xl" closeDisabled={sending}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <RecipientsLabel text={t.to} change={t.changeRecipients} onChange={onChangeRecipients} disabled={sending} />
          {recipientNames?.length ? (
            <ul aria-label={t.to} className="max-h-36 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 dark:divide-white/10 dark:border-white/15 dark:bg-white/5">
              {recipientNames.map((name, i) => (
                <li key={`${name}-${i}`} className="flex items-center gap-2.5 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300">
                  <Avatar fullName={name} size={26} />
                  <span className="min-w-0 truncate">{name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:border-white/15 dark:bg-white/5 dark:text-gray-300">{recipientLabel}</p>
          )}
        </div>

        <div>
          <FormLabel text={t.titleLabel} htmlFor={`${id}-title`} required />
          <Input id={`${id}-title`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={SURVEY_LIMITS.title} autoFocus placeholder={t.titlePlaceholder} className="input-field w-full" />
        </div>

        <div>
          <FormLabel text={t.messageLabel} htmlFor={`${id}-message`} />
          <Textarea id={`${id}-message`} value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={SURVEY_LIMITS.message} placeholder={t.messagePlaceholder} className="input-field w-full resize-none" />
        </div>

        <ol className="space-y-3">
          {questions.map((q, i) => {
            const qid = `${id}-q${i}`;
            const n = i + 1;
            return (
              <li key={i} className="rounded-xl border border-gray-200 p-3.5 dark:border-white/15">
                <div className="mb-2 flex items-center gap-1">
                  <p className="pmg-eyebrow mr-auto text-gray-500 dark:text-gray-400">{t.questionLabel(n)}</p>
                  <IconButton aria-label={t.moveUp(n)} disabled={i === 0} onClick={() => move(i, -1)}><FiArrowUp /></IconButton>
                  <IconButton aria-label={t.moveDown(n)} disabled={i === questions.length - 1} onClick={() => move(i, 1)}><FiArrowDown /></IconButton>
                  <IconButton aria-label={t.removeQuestion(n)} tone="danger" disabled={questions.length === 1} onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}><FiTrash2 /></IconButton>
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
                  <div>
                    <FormLabel text={t.questionText} htmlFor={`${qid}-prompt`} required />
                    <Input id={`${qid}-prompt`} value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} maxLength={SURVEY_LIMITS.prompt} placeholder={t.questionPlaceholder} className="input-field w-full" />
                  </div>
                  <div>
                    <FormLabel text={t.typeLabel} htmlFor={`${qid}-type`} />
                    <Select
                      id={`${qid}-type`}
                      value={q.type}
                      onChange={(e) => {
                        const type = e.target.value as SurveyQuestionType;
                        update(i, { type, options: type === 'text' ? q.options : q.options.length >= 2 ? q.options : ['', ''] });
                      }}
                      className="input-field w-full"
                    >
                      <option value="single">{t.typeSingle}</option>
                      <option value="multiple">{t.typeMultiple}</option>
                      <option value="text">{t.typeText}</option>
                    </Select>
                  </div>
                </div>

                {q.type !== 'text' && (
                  <div className="mt-3">
                    {/* One label for the list: each row is "Option n" to a screen reader. */}
                    <FormLabel text={t.optionsLabel} />
                    <ul className="space-y-1.5">
                      {q.options.map((o, k) => (
                        <li key={k} className="flex items-center gap-1.5">
                          <span className="pmg-figure w-5 shrink-0 text-right text-xs text-gray-400">{k + 1}.</span>
                          <Input
                            aria-label={t.optionLabel(k + 1)}
                            value={o}
                            onChange={(e) => update(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })}
                            maxLength={SURVEY_LIMITS.option}
                            className="input-field w-full"
                          />
                          <IconButton aria-label={t.removeOption(k + 1)} tone="danger" disabled={q.options.length <= 2} onClick={() => update(i, { options: q.options.filter((_, m) => m !== k) })}><FiX /></IconButton>
                        </li>
                      ))}
                    </ul>
                    {q.options.length < SURVEY_LIMITS.options && (
                      <DashedAddButton className="mt-2" label={t.addOption} onClick={() => update(i, { options: [...q.options, ''] })} />
                    )}
                    <Checkbox className="mt-2" label={t.allowOther} checked={q.allow_other} onChange={(on) => update(i, { allow_other: on })} />
                  </div>
                )}
                <Checkbox className="mt-2" label={t.requiredCheckbox} checked={q.required} onChange={(on) => update(i, { required: on })} />
              </li>
            );
          })}
        </ol>
        {questions.length < SURVEY_LIMITS.questions && (
          <DashedAddButton label={t.addQuestion} onClick={() => setQuestions((qs) => [...qs, blankQuestion()])} />
        )}

        <div>
          <FormLabel text={t.modeLabel} />
          <div className="space-y-2">
            <ModeOption selected={!blocking} onSelect={() => setBlocking(false)} title={t.optionalTitle} description={t.optionalDescription} />
            <ModeOption selected={blocking} onSelect={() => setBlocking(true)} title={t.blockingTitle} description={t.blockingDescription} />
          </div>
        </div>

        <div>
          <FormLabel text={t.deadlineLabel} htmlFor={`${id}-deadline`} />
          <DatePicker id={`${id}-deadline`} value={closesOn} onChange={setClosesOn} minDate={new Date(`${firstDay}T00:00:00`)} />
          <p className="mt-1 text-xs text-gray-400">{t.deadlineHint}</p>
        </div>

        <FieldError message={error} scope="form" className="text-sm text-red-500" />

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={sending}>{t.cancel}</Button>
          <Button type="submit" disabled={sending}>{sending ? t.sending : t.sendSurvey}</Button>
        </div>
      </form>
    </Modal>
  );
}
