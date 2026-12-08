// The shapes the shared mailbox (identity-service) uses for a survey, as each application's backend hands them on.

export type SurveyQuestionType = 'single' | 'multiple' | 'text';

export interface SurveyQuestion {
  id: string;
  position: number;
  type: SurveyQuestionType;
  prompt: string;
  required: boolean;
  // A choice question that also takes a free "Other" answer.
  allow_other: boolean;
  options: string[];
}

// One person's answer to one question: the positions of the options chosen, the "Other" text, or the text answered.
export interface SurveyAnswer {
  question_id: string;
  choices: number[];
  other_text: string | null;
  text: string | null;
}

// A question as the sender writes it, before it has an id.
export interface SurveyDraftQuestion {
  type: SurveyQuestionType;
  prompt: string;
  required: boolean;
  allow_other: boolean;
  options: string[];
}

export interface SurveyResultsData {
  survey: {
    id: string;
    title: string;
    message: string;
    created_at: string;
    closes_at: string | null;
    closed_at: string | null;
    closed: boolean;
    reminded_at: string | null;
    questions: SurveyQuestion[];
  };
  recipient_count: number;
  answered_count: number;
  totals: { question_id: string; answered: number; options: { label: string; count: number }[]; other_count: number }[];
  people: { user_id: string; name: string; division: string | null; answered_at: string | null; updated_at: string | null; answers: SurveyAnswer[] }[];
  pending: { user_id: string; name: string }[];
}

export const SURVEY_LIMITS = {
  title: 150,
  message: 4000,
  questions: 10,
  options: 10,
  prompt: 300,
  option: 100,
  textAnswer: 1000,
  other: 200,
} as const;
