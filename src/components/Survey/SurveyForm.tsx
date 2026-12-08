import { useId, useState, type FormEvent } from 'react';
import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { Button } from '../Button';
import { FieldError } from '../FieldError';
import { useUiText } from '../../lib/i18n';
import { SURVEY_TEXT } from './text';
import { SURVEY_LIMITS, type SurveyAnswer, type SurveyQuestion } from './types';

interface Draft { choices: number[]; other: boolean; otherText: string; text: string }

const draftOf = (q: SurveyQuestion, a: SurveyAnswer | undefined): Draft => ({
  choices: a?.choices ?? [],
  other: !!a?.other_text,
  otherText: a?.other_text ?? '',
  text: q.type === 'text' ? a?.text ?? '' : '',
});

const isEmpty = (q: SurveyQuestion, d: Draft) =>
  q.type === 'text' ? !d.text.trim() : !d.choices.length && !(d.other && d.otherText.trim());

// The answers to send: only the questions with something in them.
export function surveyAnswersOf(questions: SurveyQuestion[], drafts: Record<string, Draft>): SurveyAnswer[] {
  return questions
    .filter((q) => !isEmpty(q, drafts[q.id]))
    .map((q) => {
      const d = drafts[q.id];
      if (q.type === 'text') return { question_id: q.id, choices: [], other_text: null, text: d.text.trim() };
      return { question_id: q.id, choices: [...d.choices].sort((x, y) => x - y), other_text: d.other && d.otherText.trim() ? d.otherText.trim() : null, text: null };
    });
}

export interface SurveyFormProps {
  questions: SurveyQuestion[];
  // What the person answered before (null or omitted when they have not): the form starts from it, and its button
  // says "Save changes".
  myAnswers?: SurveyAnswer[] | null;
  // Resolves once the answers are saved; rejects with an Error whose message shows as is.
  onSubmit: (answers: SurveyAnswer[]) => Promise<void>;
  // A closed survey shows the person's answers and can no longer change.
  closed?: boolean;
  // A line above the button (e.g. when they answered); the closed notice takes its place when closed.
  note?: string | null;
  // Stretches the button across the form (the blocking popup).
  fullWidthButton?: boolean;
}

// The questions of a survey for the person answering it: one choice (round buttons), several choices (boxes), or a
// short text; a choice question can take an "Other" with its own text. Every field has its visible label, and the
// required ones are checked before sending.
export function SurveyForm({ questions, myAnswers, onSubmit, closed = false, note, fullWidthButton = false }: SurveyFormProps) {
  const t = useUiText(SURVEY_TEXT);
  const id = useId();
  const sorted = [...questions].sort((a, b) => a.position - b.position);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(sorted.map((q) => [q.id, draftOf(q, myAnswers?.find((a) => a.question_id === q.id))])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const change = (qid: string, next: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [qid]: { ...d[qid], ...next } }));
    setErrors((e) => ({ ...e, [qid]: '' }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (closed) return;
    const found: Record<string, string> = {};
    for (const q of sorted) {
      const d = drafts[q.id];
      if (q.type !== 'text' && d.other && !d.otherText.trim()) found[q.id] = t.otherRequired;
      else if (q.required && isEmpty(q, d)) found[q.id] = t.answerRequired;
    }
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`${id}-q-${Object.keys(found)[0]}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      return;
    }
    setSending(true);
    setError('');
    try {
      await onSubmit(surveyAnswersOf(sorted, drafts));
    } catch (err: any) {
      setError(err?.message || t.sendError);
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {sorted.map((q) => {
        const d = drafts[q.id];
        const qid = `${id}-q-${q.id}`;
        const hint = q.type === 'single' ? t.chooseOne : q.type === 'multiple' ? t.chooseAny : null;
        return (
          <fieldset key={q.id} id={qid} className="space-y-2" disabled={closed || sending}>
            <legend id={`${qid}-legend`} className="mb-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
              <span className="pmg-figure mr-1.5 text-gray-400">{q.position}.</span>
              {q.prompt}
              <span className={`ml-1.5 text-xs font-normal ${q.required ? 'text-red-500' : 'text-gray-400'}`}>{q.required ? `* ${t.required}` : t.optional}</span>
              {hint && <span className="block text-xs font-normal text-gray-400">{hint}</span>}
            </legend>

            {q.type === 'text' && (
              // The question above is its visible label.
              <Textarea
                id={`${qid}-text`}
                value={d.text}
                onChange={(e) => change(q.id, { text: e.target.value })}
                rows={3}
                maxLength={SURVEY_LIMITS.textAnswer}
                invalid={!!errors[q.id]}
                className="input-field w-full resize-none"
                aria-labelledby={`${qid}-legend`}
              />
            )}

            {q.type === 'single' && (
              <div className="space-y-1.5" role="radiogroup" aria-labelledby={`${qid}-legend`}>
                {q.options.map((label, i) => (
                  <label key={i} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="radio"
                      name={qid}
                      checked={!d.other && d.choices[0] === i}
                      onChange={() => change(q.id, { choices: [i], other: false })}
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-(--premium-red)"
                    />
                    {label}
                  </label>
                ))}
                {q.allow_other && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="radio"
                      name={qid}
                      checked={d.other}
                      onChange={() => change(q.id, { choices: [], other: true })}
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-(--premium-red)"
                    />
                    {t.other}
                  </label>
                )}
              </div>
            )}

            {q.type === 'multiple' && (
              <div className="space-y-1.5">
                {q.options.map((label, i) => (
                  <Checkbox
                    key={i}
                    label={label}
                    checked={d.choices.includes(i)}
                    onChange={(on) => change(q.id, { choices: on ? [...d.choices, i] : d.choices.filter((c) => c !== i) })}
                  />
                ))}
                {q.allow_other && (
                  <Checkbox label={t.other} checked={d.other} onChange={(on) => change(q.id, { other: on })} />
                )}
              </div>
            )}

            {q.type !== 'text' && q.allow_other && d.other && (
              <div className="pl-5">
                <label htmlFor={`${qid}-other`} className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{t.otherDetail}</label>
                <Input
                  id={`${qid}-other`}
                  value={d.otherText}
                  onChange={(e) => change(q.id, { otherText: e.target.value })}
                  maxLength={SURVEY_LIMITS.other}
                  invalid={!!errors[q.id]}
                  className="input-field w-full"
                  autoFocus={!closed}
                />
              </div>
            )}
            <FieldError message={errors[q.id]} />
          </fieldset>
        );
      })}

      {(closed || note) && (
        <p className="text-xs text-gray-500 dark:text-gray-400">{closed ? t.closedNotice : note}</p>
      )}
      {error && <FieldError message={error} scope="form" className="text-sm text-red-500" />}
      {!closed && (
        <div className={fullWidthButton ? '' : 'flex justify-end'}>
          <Button type="submit" disabled={sending} className={fullWidthButton ? 'w-full justify-center' : ''}>
            {sending ? t.sending : myAnswers ? t.update : t.send}
          </Button>
        </div>
      )}
    </form>
  );
}
