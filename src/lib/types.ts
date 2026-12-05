export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Subject = {
  id: string;
  name: string;
  abbr: string;
  blurb: string;
  extra?: boolean;
};

export type SubjectSummary = Subject & {
  total: number;
  counts: Record<Difficulty, number>;
  questionIds: string[];
};

export type QuestionMeta = {
  id: string;
  subject: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  order: number;
  note?: string;
  alsoAsked?: string;
};

export type FollowUp = { q: string; a: string };

export type Question = QuestionMeta & {
  answer: string;
  body: string;
  followUps: FollowUp[];
  searchText: string;
};

export type QuestionIndexItem = QuestionMeta & {
  subjectName: string;
  searchText: string;
};

export type Tag = {
  id: string;
  label: string;
  count: number;
  bySubject: { subject: string; name: string; count: number }[];
};

export type Mcq = {
  id: string;
  subject: string;
  difficulty: Difficulty;
  q: string;
  code?: string;
  options: string[];
  answer: number;
  explanation: string;
  ref?: string;
};
