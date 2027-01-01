import { CHAPTERS } from '../data/chapters';
import type { Chapter } from '../types/workbook';

const CACHE_KEY = 'sensum-content-v1';
const BUILT_IN: Chapter[] = [...CHAPTERS];

export function isChapterList(value: unknown): value is Chapter[] {
  return Array.isArray(value) && value.length > 0 && value.every((c, i) => (
    c && c.number === i + 1 && typeof c.title === 'string' && typeof c.body === 'string'
    && (c.status === 'ready' || c.status === 'development')
  ));
}

/** Повертає true, якщо контент на сторінці справді змінився. */
function apply(chapters: Chapter[]): boolean {
  if (JSON.stringify(chapters) === JSON.stringify(CHAPTERS)) return false;
  CHAPTERS.splice(0, CHAPTERS.length, ...chapters);
  return true;
}

/** Остання отримана версія — на випадок, якщо сервер відповідає повільно або недоступний. */
export function applyCachedContent() {
  try {
    const cached: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (isChapterList(cached)) apply(cached);
  } catch { /* лишається вбудований контент */ }
}

/** Завантажує опубліковану в адмінці версію. У разі помилки лишає поточний контент. */
export async function refreshContent(): Promise<boolean> {
  try {
    const response = await fetch('/api/content', { cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { chapters } = await response.json();
    const published = isChapterList(chapters) ? chapters : null;
    try {
      if (published) localStorage.setItem(CACHE_KEY, JSON.stringify(published));
      else localStorage.removeItem(CACHE_KEY);
    } catch { /* локальна копія необов'язкова */ }
    return apply(published ?? BUILT_IN);
  } catch (error) {
    console.error('Published content is unavailable:', error);
    return false;
  }
}
