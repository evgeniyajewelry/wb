export interface ContentChapter {
  number: number;
  title: string;
  body: string;
  status: 'ready' | 'development';
}

const MAX_CHAPTERS = 100;
const MAX_TITLE = 200;
const MAX_BODY = 100_000;
const MAX_TOTAL = 2_000_000;

/** Повертає очищений список розділів або текст помилки. Номери мають іти підряд: за ними зберігається прогрес читачів. */
export function validateChapters(value: unknown): { chapters: ContentChapter[] } | { error: string } {
  if (!Array.isArray(value) || value.length < 1) return { error: 'Потрібен щонайменше один розділ.' };
  if (value.length > MAX_CHAPTERS) return { error: `Забагато розділів: максимум ${MAX_CHAPTERS}.` };
  const chapters: ContentChapter[] = [];
  for (const [index, item] of value.entries()) {
    const number = index + 1;
    if (!item || item.number !== number || typeof item.title !== 'string' || typeof item.body !== 'string'
      || (item.status !== 'ready' && item.status !== 'development')) {
      return { error: `Розділ ${number}: некоректні дані. Оновіть сторінку.` };
    }
    const title = item.title.trim();
    const body = item.body.replace(/\r\n?/g, '\n').trim();
    if (!title) return { error: `Розділ ${number}: додайте назву.` };
    if (title.length > MAX_TITLE) return { error: `Розділ ${number}: назва довша за ${MAX_TITLE} символів.` };
    if (body.length > MAX_BODY) return { error: `Розділ ${number}: текст довший за ${MAX_BODY} символів.` };
    if (item.status === 'ready' && !body) return { error: `Розділ ${number}: додайте текст або виберіть «На доопрацюванні».` };
    chapters.push({ number, title, body, status: item.status });
  }
  if (JSON.stringify(chapters).length > MAX_TOTAL) return { error: 'Загальний обсяг тексту завеликий.' };
  return { chapters };
}
