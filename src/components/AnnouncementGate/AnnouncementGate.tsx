import { FiAlertCircle } from 'react-icons/fi';
import { useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '../Avatar';
import { SurveyForm } from '../Survey/SurveyForm';
import { SURVEY_TEXT } from '../Survey/text';
import type { SurveyAnswer, SurveyQuestion } from '../Survey/types';
import { useUiText } from '../../lib/i18n';

// A work date is a calendar day, not an instant: `new Date('2026-11-13')` is midnight UTC, which a person west of
// UTC sees as the evening of the 12th. Built from its own year, month and day it stays on the day it names.
function localDay(workDate: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(workDate);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(workDate);
}

export interface AnnouncementSubmissionSummaryRow {
  project_number: string | number;
  project_name: string;
  task_label?: string | null;
  took_lunch?: boolean;
  hours: number | string;
  // Dollars paid by the job (piece work). A row with an amount and no hours
  // shows the amount instead of "0h"; with both, it shows both.
  amount?: number | null;
}

// "$250.00" in English, "250,00 $" in French: the locale of the card's date line.
function formatAmount(amount: number, locale?: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' }).format(amount);
}

// What the figure on a summary row reads: hours, dollars, or both.
function rowFigure(r: AnnouncementSubmissionSummaryRow, locale?: string): string {
  const hasAmount = r.amount != null && Number(r.amount) > 0;
  const hasHours = Number(r.hours) > 0;
  if (hasAmount && !hasHours) return formatAmount(Number(r.amount), locale);
  if (hasAmount) return `${r.hours}h · ${formatAmount(Number(r.amount), locale)}`;
  return `${r.hours}h`;
}

// Raised from a timesheet submission's own thread, shown ABOVE the message -
// optional, since not every consumer has a concept of submissions at all
// (an intranet app with no timesheets has nothing to put here, and the card
// simply never renders).
export interface AnnouncementSubmissionSummary {
  work_date: string;
  status: string;
  rows: AnnouncementSubmissionSummaryRow[];
}

export interface AnnouncementItem {
  id: string;
  sender_name?: string | null;
  title: string;
  message: string;
  requires_reply: boolean;
  submission_summary?: AnnouncementSubmissionSummary | null;
  // Everyone the message went to. When more than one person is listed the
  // gate says it is a group message and names them, so a reply isn't mistaken
  // for a private one-to-one answer. Omit for a single-recipient message.
  recipients?: { id?: string; name: string }[] | null;
  // A survey that holds the app: answered right here, with its questions, instead of a reply.
  survey?: { questions: SurveyQuestion[]; my_answers?: SurveyAnswer[] | null } | null;
}

export interface AnnouncementGateLabels {
  messageFrom: string;
  // Shown instead of a blank byline when sender_name is missing.
  defaultSender: string;
  queuePosition: (total: number) => string;
  replyLabel: string;
  replyPlaceholder: string;
  replyRequiredError: string;
  // Fallback shown when onRespond rejects without its own message.
  sendError: string;
  sending: string;
  sendReply: string;
  gotIt: string;
  needsReplyNotice: string;
  confirmReadNotice: string;
  waitingBehind: (n: number) => string;
  // "Group message · 5 people". Omit to never show the group notice.
  groupMessage?: (count: number) => string;
  // Only used inside a submission-summary card - omit both if no item in
  // `queue` will ever carry one.
  noTask?: string;
  lunch?: string;
  // Passed to `Date.toLocaleDateString` for a submission summary's date
  // line (e.g. 'en-CA'/'fr-CA'). Defaults to the browser's own locale.
  dateLocale?: string;
  // "Answer this survey to carry on." Defaults to the built-in text.
  surveyNotice?: string;
}

export interface AnnouncementGateProps {
  // The pending queue, earliest-owed first - only `queue[0]` renders. Keeping
  // this fresh (polling, refetch-on-focus, a query library's own mechanism)
  // is entirely the host's own concern; this component has no network code
  // of its own.
  queue: AnnouncementItem[];
  // Resolves once the response is accepted (the caller advances its own
  // queue state), rejects with an Error whose message displays as-is,
  // falling back to labels.sendError. `reply` is the trimmed textarea value,
  // '' when the sender didn't require one.
  onRespond: (id: string, reply: string) => Promise<void>;
  // Saves the answers of a survey in the queue (the caller then advances its queue). Without it a survey shows as an
  // ordinary message.
  onAnswerSurvey?: (id: string, answers: SurveyAnswer[]) => Promise<void>;
  labels: AnnouncementGateLabels;
}

// Blocks the app while the signed-in user owes someone an answer - pulled out
// of timesheet-payroll-system and pmg-intranet, which had each hand-written
// their own version (pmg's: ~half as developed - no queue-position dots, no
// submission-summary card). Deliberately has no dismiss path at all: no close
// button, no Escape handler, no backdrop click - the whole point is that it
// cannot be dismissed without responding.
export function AnnouncementGate({ queue, onRespond, onAnswerSurvey, labels: t }: AnnouncementGateProps) {
  const surveyText = useUiText(SURVEY_TEXT);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const id = useId();
  const gateRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);

  const current = queue[0];
  const currentId = current?.id;
  // A reply belongs to the message it was typed for. When the message on screen changes (the one answered elsewhere,
  // in another tab, leaves the queue while this one is half typed), the box starts empty: it used to keep the text, and
  // one Send put it on the next message.
  const [replyFor, setReplyFor] = useState(currentId);
  if (replyFor !== currentId) {
    setReplyFor(currentId);
    setReply('');
    setError('');
  }
  // The Tab trap below only works once the focus is inside. A message with a reply box got there through the box's
  // autoFocus; one that only asks to be acknowledged had nothing taking the focus, so it stayed on the page behind and
  // Tab, Enter and the keyboard went on working it. So: each message takes the focus (on its button when there is no
  // box), and focus that ends up outside the gate (a click on something behind it, a script) is brought back.
  useEffect(() => {
    if (!currentId) return;
    const gate = gateRef.current;
    if (gate && !gate.contains(document.activeElement)) {
      (gate.querySelector<HTMLElement>('textarea, input') ?? actionRef.current)?.focus();
    }
    const keepInside = (e: FocusEvent) => {
      const g = gateRef.current;
      if (g && e.target instanceof Node && !g.contains(e.target)) {
        (g.querySelector<HTMLElement>('textarea, input') ?? actionRef.current)?.focus();
      }
    };
    document.addEventListener('focusin', keepInside);
    return () => document.removeEventListener('focusin', keepInside);
  }, [currentId]);

  if (!current) return null;

  async function submit() {
    if (!current) return;
    if (current.requires_reply && !reply.trim()) {
      setError(t.replyRequiredError);
      return;
    }
    setSending(true);
    setError('');
    try {
      await onRespond(current.id, reply.trim());
      setReply('');
    } catch (err: any) {
      setError(err?.message || t.sendError);
    } finally {
      setSending(false);
    }
  }

  const sender = current.sender_name ?? t.defaultSender;
  const survey = onAnswerSurvey && current.survey ? current.survey : null;

  return (
    // Scroll on the BACKDROP, not the card: centring a taller-than-viewport
    // dialog clips its top, and this is the one dialog with no way out - a
    // long message on a phone could put the button somewhere unreachable.
    <div
      ref={gateRef}
      // A blocking dialog: said so to assistive technology, and Tab stays inside it. Without this a keyboard user
      // could tab out into the page behind and ignore a message that is meant to be answered first.
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-from ${id}-sender`}
      onKeyDown={(e) => {
        if (e.key !== 'Tab' || !gateRef.current) return;
        const items = Array.from(gateRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'));
        if (items.length === 0) { e.preventDefault(); return; }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
        else if (!gateRef.current.contains(active)) { e.preventDefault(); first.focus(); }
      }}
      className="fixed inset-0 z-200 overflow-y-auto bg-black/60 backdrop-blur-sm"
    >
      <div className="min-h-full flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-(--premium-dark-grey) shadow-2xl border border-gray-100 dark:border-white/10">

          {/* The sender leads. The difference between "the system is asking"
              and "your foreman is asking" decides how seriously this gets
              taken. */}
          <div className="relative pmg-field px-6 py-4">
            <div className="absolute inset-0 pmg-bars pointer-events-none" />
            <div className="relative flex items-center gap-3.5">
              <Avatar fullName={sender} size={44} color="rgba(255,255,255,0.15)" />
              <div className="min-w-0">
                <p id={`${id}-from`} className="pmg-eyebrow text-white/70 mb-1">{t.messageFrom}</p>
                <p id={`${id}-sender`} className="font-heading font-black text-lg text-white leading-none truncate">{sender}</p>
              </div>

              {/* Queue position, out of the byline and into its own control.
                  "1 of 3" as a trailing sentence fragment is the difference
                  between answering one message and discovering two more
                  behind it. */}
              {queue.length > 1 && (
                <div className="ml-auto shrink-0 text-right">
                  <p className="pmg-eyebrow text-white/70 mb-1.5">{t.queuePosition(queue.length)}</p>
                  <div className="flex gap-1 justify-end">
                    {queue.map((q, i) => (
                      <span key={q.id} className={`h-1.5 rounded-full ${i === 0 ? 'w-5 bg-white' : 'w-1.5 bg-white/35'}`} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="pmg-stripe h-0.75" />

          <div className="px-6 py-5">
            {/* A reply here is read by everyone on the thread, not just the
                sender - say so up front, with the names, before they type. */}
            {t.groupMessage && current.recipients && current.recipients.length > 1 && (
              <div className="mb-3 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 dark:border-white/10 dark:bg-white/5">
                <p className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">{t.groupMessage(current.recipients.length)}</p>
                {/* One person per line with their avatar, in a box that scrolls: a message to a whole
                    division used to become a wall of names pushing the message down. */}
                <ul className="max-h-36 divide-y divide-gray-100 overflow-y-auto border-t border-gray-100 dark:divide-white/10 dark:border-white/10">
                  {current.recipients.map((r, i) => (
                    <li key={`${r.id ?? r.name}-${i}`} className="flex items-center gap-2.5 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300">
                      <Avatar fullName={r.name} size={24} />
                      <span className="min-w-0 truncate">{r.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <h2 className="font-heading font-extrabold text-lg text-gray-900 dark:text-gray-100 mb-4">{current.title}</h2>

            {/* Shown ABOVE the message so a worker asked to confirm their
                hours sees what they actually logged first, then reads the
                question about it. */}
            {current.submission_summary && (
              <div className="mb-4 rounded-xl border border-gray-100 dark:border-white/10 overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2 bg-gray-50 dark:bg-white/5">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {localDay(current.submission_summary.work_date).toLocaleDateString(t.dateLocale, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </p>
                  <span className="text-[11px] font-medium capitalize text-gray-400">{current.submission_summary.status}</span>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-white/5">
                  {current.submission_summary.rows.map((r, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 px-3.5 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="text-gray-800 dark:text-gray-100 truncate">#{r.project_number} {r.project_name}</p>
                        <p className="text-xs text-gray-400 truncate">
                          {r.task_label ?? t.noTask}{r.took_lunch ? ` · ${t.lunch}` : ''}
                        </p>
                      </div>
                      <span className="pmg-figure text-sm text-gray-900 dark:text-gray-100 shrink-0">{rowFigure(r, t.dateLocale)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* whitespace-pre-wrap so the sender's own line breaks survive */}
            <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap mb-5">{current.message}</p>

            {survey && (
              // Keyed by the item: the next survey in the queue starts with its own empty answers.
              <div className="mb-1">
                <SurveyForm key={current.id} questions={survey.questions} myAnswers={survey.my_answers} fullWidthButton
                  onSubmit={(answers) => onAnswerSurvey!(current.id, answers)} />
              </div>
            )}

            {!survey && current.requires_reply && (
              <div className="mb-4">
                <label htmlFor={`${id}-reply`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {t.replyLabel}<span className="text-red-500 ml-0.5">*</span>
                </label>
                <textarea
                  id={`${id}-reply`}
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  autoFocus
                  className="input-field resize-none"
                  placeholder={t.replyPlaceholder}
                />
                <p className="text-xs text-gray-400 mt-1.5 text-right">
                  <span className="pmg-figure">{reply.length}</span> / <span className="pmg-figure">2000</span>
                </p>
              </div>
            )}

            {!survey && error && <p className="mb-3 text-sm" style={{ color: 'var(--premium-red)' }}>{error}</p>}

            {!survey && <button type="button"
              ref={actionRef}
              onClick={submit}
              disabled={sending}
              className="btn-primary w-full py-2.5 text-sm disabled:opacity-60"
            >
              {sending ? t.sending : current.requires_reply ? t.sendReply : t.gotIt}
            </button>}

            {/* Amber and boxed: "you cannot leave yet" is a standing
                condition, which is what the amber channel means everywhere
                else here. */}
            <div
              className="flex items-start gap-2.5 mt-3 rounded-lg px-3 py-2.5 border"
              style={{ borderColor: 'rgba(250,173,0,0.45)', backgroundColor: 'rgba(250,173,0,0.10)' }}
            >
              <FiAlertCircle size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--premium-orange)' }} />
              <p className="text-xs text-gray-700 dark:text-gray-200">
                {survey ? t.surveyNotice ?? surveyText.surveyNotice : current.requires_reply ? t.needsReplyNotice : t.confirmReadNotice}
                {queue.length > 1 && t.waitingBehind(queue.length - 1)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
