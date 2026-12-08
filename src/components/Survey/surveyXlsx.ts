import { downloadBlob } from '../../lib/download';
import { SURVEY_TEXT } from './text';
import { surveyAnswerText } from './SurveyResults';
import type { SurveyResultsData } from './types';

// "2026-12-08 14:05" on the device's clock.
function stamp(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// The rows of a survey's Excel file: a header, then one row per person it was sent to, with when they answered (empty
// if they have not) and one column per question.
export function surveyXlsxRows(data: SurveyResultsData, lang: 'en' | 'fr' = 'en'): string[][] {
  const t = SURVEY_TEXT[lang];
  const questions = [...data.survey.questions].sort((a, b) => a.position - b.position);
  return [
    [t.nameColumn, t.divisionColumn, t.answeredColumn, ...questions.map((q) => `${q.position}. ${q.prompt}`)],
    ...data.people.map((p) => [
      p.name,
      p.division ?? '',
      p.answered_at ? stamp(p.answered_at) : '',
      ...questions.map((q) => surveyAnswerText(q, p.answers.find((a) => a.question_id === q.id), t.other)),
    ]),
  ];
}

// Builds the file in the browser and downloads it. The spreadsheet library is loaded only now.
export async function downloadSurveyXlsx(data: SurveyResultsData, filename: string, lang: 'en' | 'fr' = 'en'): Promise<void> {
  const XLSX = await import('xlsx');
  const sheet = XLSX.utils.aoa_to_sheet(surveyXlsxRows(data, lang));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, SURVEY_TEXT[lang].sheetName);
  const bytes = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
}
