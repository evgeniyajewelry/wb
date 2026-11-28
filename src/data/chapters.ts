import rawChapters from './chapters.json';
import type { Chapter } from '../types/workbook';

export const CHAPTERS: Chapter[] = rawChapters as Chapter[];

export const PARAGRAPHS_PER_PAGE = 5;

export function getChapterParagraphs(chapter: Chapter): string[] {
  const content = chapter.body?.trim() || 'Матеріал ще не додано.';
  return content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
}

export function getChapterPageCount(chapter: Chapter): number {
  const paragraphs = getChapterParagraphs(chapter);
  return Math.max(1, Math.ceil(paragraphs.length / PARAGRAPHS_PER_PAGE));
}

export function getChapterExcerpt(chapter: Chapter): string {
  const paragraphs = getChapterParagraphs(chapter);
  const cleanFirst = (paragraphs[0] || '')
    .replace(/<\/?u>/g, '')
    .replace(/\*\*\*/g, '')
    .replace(/\*\*/g, '')
    .replace(/^\*|\*$/g, '')
    .replace(/^Notes:\s*/i, '')
    .trim();

  if (cleanFirst.length > 115) {
    return `${cleanFirst.slice(0, 112).trim()}…`;
  }
  return cleanFirst;
}

export interface PracticeMetadata {
  chapter: Chapter;
  exerciseTitle: string;
  goal: string;
  durationLabel: string;
  suggestedMinutes: number;
}

export function extractPracticeMetadata(chapter: Chapter): PracticeMetadata | null {
  if (!chapter.body || !/вправа|практик/i.test(chapter.body)) {
    return null;
  }

  const lines = chapter.body
    .split('\n')
    .map((l) => l.replace(/<\/?u>/g, '').replace(/\*\*/g, '').trim())
    .filter(Boolean);

  const titleLine =
    lines.find((l) => /вправа/i.test(l)) || `Практика розділу ${chapter.number}`;

  const cleanTitle = titleLine
    .replace(/^[^\p{L}\p{N}«"']+/u, '')
    .replace(/^Вправа\s*(№?\d+)?\s*:?\s*/i, '')
    .replace(/[«»]/g, '')
    .trim();

  const goalLineIdx = lines.findIndex((l) => /^Мета:/i.test(l));
  let goal = '';
  if (goalLineIdx !== -1) {
    const inlineGoal = lines[goalLineIdx].replace(/^Мета:\s*/i, '').trim();
    if (inlineGoal) {
      goal = inlineGoal;
    } else if (lines[goalLineIdx + 1]) {
      goal = lines[goalLineIdx + 1];
    }
  }

  const durationLineIdx = lines.findIndex((l) => /^(Тривалість|Час):/i.test(l));
  let durationLabel = '5–10 хвилин';
  if (durationLineIdx !== -1) {
    const inlineDur = lines[durationLineIdx].replace(/^(Тривалість|Час):\s*/i, '').trim();
    if (inlineDur) {
      durationLabel = inlineDur;
    } else if (lines[durationLineIdx + 1]) {
      durationLabel = lines[durationLineIdx + 1];
    }
  } else {
    const parenDuration = titleLine.match(/\(([^)]*хвилин[^)]*)\)/i);
    if (parenDuration) {
      durationLabel = parenDuration[1];
    }
  }

  const numMatch = durationLabel.match(/(\d+)/);
  const suggestedMinutes = numMatch ? Math.min(30, Math.max(1, parseInt(numMatch[1], 10))) : 5;

  return {
    chapter,
    exerciseTitle: cleanTitle || chapter.title,
    goal: goal || getChapterExcerpt(chapter),
    durationLabel: durationLabel.replace(/\.$/, ''),
    suggestedMinutes,
  };
}
