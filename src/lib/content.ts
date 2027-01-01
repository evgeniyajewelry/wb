import { CHAPTERS } from '../data/chapters';
import type { Chapter } from '../types/workbook';

const CACHE_KEY = 'sensum-content-v1';

export function isChapterList(value: unknown): value is Chapter[] {
  return Array.isArray(value) && value.length > 0 && value.every((c, i) => (
    c && c.number === i + 1 && typeof c.title === 'string' && typeof c.body === 'string'
    && (c.status === 'ready' || c.status === 'development')
  ));
}

/**
 * Підставляє опублікований в адмінці контент до першого показу сайту.
 * Якщо сервер недоступний — остання збережена копія, а без неї вбудований контент.
 */
export async function loadPublishedContent(): Promise<void> {
  let chapters: unknown = null;
  try {
    const response = await fetch('/api/content', { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error(String(response.status));
    chapters = (await response.json()).chapters;
    try {
      if (isChapterList(chapters)) localStorage.setItem(CACHE_KEY, JSON.stringify(chapters));
      else localStorage.removeItem(CACHE_KEY);
    } catch { /* локальна копія необов'язкова */ }
  } catch {
    try { chapters = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null'); } catch { /* вбудований контент */ }
  }
  if (isChapterList(chapters)) CHAPTERS.splice(0, CHAPTERS.length, ...chapters);
}
