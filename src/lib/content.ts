import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import 'server-only';
import { z } from 'zod';
import { normalize } from './search';
import { DIFFICULTIES, type Mcq, type Question, type QuestionIndexItem, type Subject, type SubjectSummary, type Tag } from './types';

const CONTENT_DIR = path.join(process.cwd(), 'content');

const subjectSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  abbr: z.string().min(1).max(3),
  blurb: z.string().min(1),
  extra: z.boolean().optional(),
});

const frontmatterSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    title: z.string().min(3),
    difficulty: z.enum(DIFFICULTIES),
    tags: z.array(z.string()).min(1),
    order: z.number().int(),
    answer: z.string().min(10),
    note: z.string().min(1).optional(),
    alsoAsked: z.string().min(3).optional(),
    followUps: z
      .array(z.object({ q: z.string().min(8), a: z.string().min(10) }).strict())
      .max(4)
      .optional(),
  })
  .strict();

const mcqSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    difficulty: z.enum(DIFFICULTIES),
    q: z.string().min(3),
    code: z.string().min(1).optional(),
    options: z.array(z.string().min(1)).length(4),
    answer: z.number().int().min(0).max(3),
    explanation: z.string().min(10),
    ref: z.string().optional(),
  })
  .strict();

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
}

function fail(where: string, message: string): never {
  throw new Error(`Content error in ${where}: ${message}`);
}

function toSearchText(parts: string[]) {
  const text = parts
    .join(' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_#>|[\]()-]/g, ' ');
  return normalize(text);
}

type Store = {
  subjects: Subject[];
  tags: Record<string, string>;
  questions: Question[];
  mcqs: Mcq[];
  cheatSheets: Record<string, string>;
};

let store: Store | null = null;

/** Cached only in production builds; in dev the files are re-read so content edits show on refresh. */
function load(): Store {
  if (store && process.env.NODE_ENV === 'production') return store;

  const subjects = z.array(subjectSchema).parse(readJson('subjects.json'));
  const tags = z.record(z.string(), z.string()).parse(readJson('tags.json'));
  const questions: Question[] = [];
  const mcqs: Mcq[] = [];
  const cheatSheets: Record<string, string> = {};

  for (const subject of subjects) {
    const dir = path.join(CONTENT_DIR, 'questions', subject.id);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')) : [];

    for (const file of files) {
      const where = `questions/${subject.id}/${file}`;
      const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
      const parsed = frontmatterSchema.safeParse(data);
      if (!parsed.success) fail(where, z.prettifyError(parsed.error));
      const { followUps = [], ...meta } = parsed.data;
      for (const tag of meta.tags) if (!tags[tag]) fail(where, `unknown tag "${tag}"`);
      const body = content.trim();
      questions.push({
        ...meta,
        subject: subject.id,
        body,
        followUps,
        searchText: toSearchText([
          meta.title,
          meta.alsoAsked ?? '',
          meta.answer,
          meta.tags.join(' '),
          body,
          ...followUps.map((f) => `${f.q} ${f.a}`),
        ]),
      });
    }

    const mcqFile = path.join(CONTENT_DIR, 'mcq', `${subject.id}.json`);
    if (fs.existsSync(mcqFile)) {
      const parsed = z.array(mcqSchema).safeParse(JSON.parse(fs.readFileSync(mcqFile, 'utf8')));
      if (!parsed.success) fail(`mcq/${subject.id}.json`, z.prettifyError(parsed.error));
      for (const mcq of parsed.data) mcqs.push({ ...mcq, subject: subject.id });
    }

    const cheatFile = path.join(CONTENT_DIR, 'cheatsheets', `${subject.id}.md`);
    if (fs.existsSync(cheatFile)) cheatSheets[subject.id] = fs.readFileSync(cheatFile, 'utf8').trim();
  }

  const questionIds = new Set<string>();
  for (const q of questions) {
    if (questionIds.has(q.id)) fail(`questions/${q.subject}`, `duplicate question id "${q.id}"`);
    questionIds.add(q.id);
  }
  const mcqIds = new Set<string>();
  for (const m of mcqs) {
    if (mcqIds.has(m.id)) fail(`mcq/${m.subject}.json`, `duplicate MCQ id "${m.id}"`);
    mcqIds.add(m.id);
    if (m.ref && !questionIds.has(m.ref)) fail(`mcq/${m.subject}.json`, `"${m.id}" refs unknown question "${m.ref}"`);
  }

  questions.sort((a, b) => a.order - b.order);
  store = { subjects, tags, questions, mcqs, cheatSheets };
  return store;
}

export function getSubjects(): SubjectSummary[] {
  const { subjects, questions } = load();
  return subjects.map((subject) => {
    const own = questions.filter((q) => q.subject === subject.id);
    return {
      ...subject,
      total: own.length,
      counts: {
        easy: own.filter((q) => q.difficulty === 'easy').length,
        medium: own.filter((q) => q.difficulty === 'medium').length,
        hard: own.filter((q) => q.difficulty === 'hard').length,
      },
      questionIds: own.map((q) => q.id),
    };
  });
}

export function getSubject(id: string) {
  return getSubjects().find((s) => s.id === id);
}

export function getQuestions(subjectId: string) {
  return load().questions.filter((q) => q.subject === subjectId);
}

export function getQuestionsByTag(tagId: string) {
  const { subjects, questions } = load();
  const order = new Map(subjects.map((s, i) => [s.id, i]));
  return questions.filter((q) => q.tags.includes(tagId)).sort((a, b) => (order.get(a.subject) ?? 0) - (order.get(b.subject) ?? 0));
}

export function getQuestionIndex(): QuestionIndexItem[] {
  const { subjects, questions } = load();
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  return questions.map(({ id, subject, title, difficulty, tags, order, answer, alsoAsked }) => ({
    id,
    subject,
    subjectName: names.get(subject) ?? subject,
    title,
    difficulty,
    tags,
    order,
    searchText: toSearchText([title, alsoAsked ?? '', answer, tags.join(' ')]),
  }));
}

export function getTags(): Tag[] {
  const { subjects, tags, questions } = load();
  return Object.entries(tags)
    .map(([id, label]) => {
      const tagged = questions.filter((q) => q.tags.includes(id));
      return {
        id,
        label,
        count: tagged.length,
        bySubject: subjects
          .map((s) => ({ subject: s.id, name: s.name, count: tagged.filter((q) => q.subject === s.id).length }))
          .filter((s) => s.count > 0),
      };
    })
    .filter((t) => t.count > 0);
}

export function getTagLabels() {
  return load().tags;
}

export function getCheatSheet(subjectId: string) {
  return load().cheatSheets[subjectId] ?? null;
}

export function getMcqs() {
  return load().mcqs;
}
