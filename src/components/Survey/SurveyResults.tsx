import { useState } from 'react';
import { FiBell, FiDownload } from 'react-icons/fi';
import { Button } from '../Button';
import { ProgressBar } from '../ProgressBar';
import { Avatar } from '../Avatar';
import { useToast } from '../Toaster';
import { useUiLang, useUiText } from '../../lib/i18n';
import { SURVEY_TEXT, type SurveyText } from './text';
import type { SurveyAnswer, SurveyQuestion, SurveyResultsData } from './types';

export interface SurveyResultsProps {
  data: SurveyResultsData;
  // Sends the reminder to whoever is missing; resolves with how many were reminded. Omit to hide the button.
  onRemind?: () => Promise<number>;
  // Downloads the Excel file. Omit to hide the button.
  onDownload?: () => void | Promise<void>;
  // Today where the sender is (YYYY-MM-DD), to tell whether today's reminder went out. Defaults to the device's day.
  today?: string;
  labels?: Partial<SurveyText>;
}

const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);

function dayOf(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// One answer as the table reads it: the options chosen, then "Other: ..."; the text of a text question.
export function surveyAnswerText(q: SurveyQuestion, a: SurveyAnswer | undefined, otherLabel: string): string {
  if (!a) return '';
  if (q.type === 'text') return a.text ?? '';
  const parts = a.choices.map((i) => q.options[i]).filter((o): o is string => o !== undefined);
  if (a.other_text) parts.push(`${otherLabel}: ${a.other_text}`);
  return parts.join('; ');
}

// A survey's results, for the side that sent it: how many answered, the totals of each option (with the "Other" and
// text answers listed), who is still missing with the once-a-day reminder, and each person's answers.
export function SurveyResults({ data, onRemind, onDownload, today, labels }: SurveyResultsProps) {
  const t: SurveyText = { ...useUiText(SURVEY_TEXT), ...labels };
  const locale = useUiLang() === 'fr' ? 'fr-CA' : 'en-CA';
  const { toast } = useToast();
  const [reminding, setReminding] = useState(false);
  const [remindedNow, setRemindedNow] = useState(false);
  const { survey } = data;
  const questions = [...survey.questions].sort((a, b) => a.position - b.position);
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const remindedToday = remindedNow || (!!survey.reminded_at && dayOf(survey.reminded_at) === (today ?? dayOf(new Date().toISOString())));

  async function remind() {
    if (!onRemind) return;
    setReminding(true);
    try {
      const n = await onRemind();
      setRemindedNow(true);
      toast(t.remindedToast(n), 'success');
    } catch (err: any) {
      toast(err?.message || t.remindError, 'error');
    } finally {
      setReminding(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-200 p-4 dark:border-white/15">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${survey.closed ? 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300' : 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'}`}>
            {survey.closed ? t.closedBadge : t.openBadge}
          </span>
          {survey.closes_at && !survey.closed_at && <span className="text-xs text-gray-500 dark:text-gray-400">{t.closesOn(when(survey.closes_at))}</span>}
          {onDownload && (
            <Button variant="secondary" size="sm" className="ml-auto" onClick={() => void onDownload()}>
              <FiDownload /> {t.download}
            </Button>
          )}
        </div>
        <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-100">
          <span className="pmg-figure">{t.answeredCount(data.answered_count, data.recipient_count)}</span>
        </p>
        <ProgressBar className="mt-2" ratio={data.recipient_count ? data.answered_count / data.recipient_count : 0} label={t.answeredCount(data.answered_count, data.recipient_count)} />
      </div>

      <section aria-label={t.resultsHeading} className="space-y-3">
        {questions.map((q) => {
          const total = data.totals.find((x) => x.question_id === q.id);
          const answered = total?.answered ?? 0;
          const others = data.people.flatMap((p) => p.answers.filter((a) => a.question_id === q.id && a.other_text).map((a) => ({ name: p.name, text: a.other_text! })));
          const texts = q.type === 'text' ? data.people.flatMap((p) => p.answers.filter((a) => a.question_id === q.id && a.text).map((a) => ({ name: p.name, text: a.text! }))) : [];
          return (
            <div key={q.id} className="rounded-xl border border-gray-200 p-4 dark:border-white/15">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100"><span className="pmg-figure mr-1.5 text-gray-400">{q.position}.</span>{q.prompt}</p>
              <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">{t.answersCount(answered)}</p>
              {q.type !== 'text' && (
                <ul className="space-y-2">
                  {(total?.options ?? q.options.map((label) => ({ label, count: 0 }))).map((o, i) => (
                    <li key={i}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-gray-700 dark:text-gray-200">{o.label}</span>
                        <span className="pmg-figure shrink-0 text-gray-900 dark:text-gray-100">{o.count} · {pct(o.count, answered)}%</span>
                      </div>
                      <ProgressBar ratio={answered ? o.count / answered : 0} label={`${o.label}: ${o.count}`} />
                    </li>
                  ))}
                  {q.allow_other && (
                    <li>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-gray-700 dark:text-gray-200">{t.other}</span>
                        <span className="pmg-figure shrink-0 text-gray-900 dark:text-gray-100">{total?.other_count ?? 0} · {pct(total?.other_count ?? 0, answered)}%</span>
                      </div>
                      <ProgressBar ratio={answered ? (total?.other_count ?? 0) / answered : 0} tone="steel" label={`${t.other}: ${total?.other_count ?? 0}`} />
                    </li>
                  )}
                </ul>
              )}
              {(others.length > 0 || texts.length > 0) && (
                <div className="mt-3">
                  <p className="pmg-eyebrow mb-1.5 text-gray-500 dark:text-gray-400">{q.type === 'text' ? t.textAnswers : t.otherAnswers}</p>
                  <ul className="max-h-60 space-y-1.5 overflow-y-auto">
                    {(q.type === 'text' ? texts : others).map((x, i) => (
                      <li key={i} className="rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-white/5">
                        <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">{x.name}</span>
                        <span className="whitespace-pre-wrap text-gray-800 dark:text-gray-100">{x.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {q.type === 'text' && !texts.length && <p className="text-sm text-gray-400">{t.noAnswersYet}</p>}
            </div>
          );
        })}
      </section>

      <section className="rounded-xl border border-gray-200 p-4 dark:border-white/15" aria-label={t.pendingHeading}>
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {data.pending.length ? t.missingCount(data.pending.length, data.recipient_count) : t.everyoneAnswered}
          </p>
          {onRemind && data.pending.length > 0 && !survey.closed && (
            <Button size="sm" className="ml-auto" onClick={() => void remind()} disabled={reminding || remindedToday}>
              <FiBell /> {reminding ? t.reminding : t.remind}
            </Button>
          )}
        </div>
        {onRemind && data.pending.length > 0 && !survey.closed && (
          <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">{remindedToday ? t.remindedToday : t.remindHint}</p>
        )}
        {data.pending.length > 0 && (
          <ul className="max-h-60 divide-y divide-gray-100 overflow-y-auto dark:divide-white/10">
            {data.pending.map((p) => (
              <li key={p.user_id} className="flex items-center gap-2.5 py-1.5 text-sm text-gray-700 dark:text-gray-300">
                <Avatar fullName={p.name} size={24} />
                <span className="min-w-0 truncate">{p.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label={t.peopleHeading}>
        <p className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">{t.peopleHeading}</p>
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/15">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-500 dark:bg-white/5 dark:text-gray-400">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">{t.nameColumn}</th>
                <th scope="col" className="px-3 py-2 font-semibold">{t.answeredColumn}</th>
                {questions.map((q) => <th key={q.id} scope="col" className="min-w-40 px-3 py-2 font-semibold">{q.position}. {q.prompt}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/10">
              {data.people.map((p) => (
                <tr key={p.user_id}>
                  <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-medium text-gray-800 dark:text-gray-100">{p.name}</th>
                  <td className="whitespace-nowrap px-3 py-2 text-gray-500 dark:text-gray-400">{p.answered_at ? when(p.answered_at) : t.notAnswered}</td>
                  {questions.map((q) => (
                    <td key={q.id} className="px-3 py-2 text-gray-700 dark:text-gray-200">{surveyAnswerText(q, p.answers.find((a) => a.question_id === q.id), t.other)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
