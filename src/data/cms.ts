import { get, push, ref, update } from 'firebase/database';
import { database } from '../lib/firebase';
import { CHAPTERS, extractPracticeMetadata } from './chapters';
import type { Chapter } from '../types/workbook';

export interface Practice { id: string; chapter: number; title: string; goal: string; instructions: string; minutes: number; enabled: boolean }
export interface SiteSettings { title: string; description: string; contact: string }
export interface MediaItem { id: string; name: string; type: string; size: number; url: string; data: string }
export type HistoryKind = 'content' | 'practices' | 'settings' | 'media';
export interface HistoryItem { id: string; date: string; kind: HistoryKind; count: number }
export const DEFAULT_SETTINGS: SiteSettings = { title: 'Sensum', description: 'Простір навчання та відкриттів', contact: '' };
export let siteSettings: SiteSettings = DEFAULT_SETTINGS;
export let publishedPractices: Practice[] | null = null;

function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  return JSON.parse(value) as T;
}
function bounded<T>(promise: Promise<T>, ms = 5000): Promise<T> {
  return Promise.race([promise, new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error('Firebase timeout')), ms))]);
}
function historyEntry(kind: HistoryKind, payload: unknown, itemId?: string) {
  const key = push(ref(database, 'cms/history')).key!;
  return { path: 'cms/history/' + key, value: { date: new Date().toISOString(), kind, payload: JSON.stringify(payload), ...(itemId ? { itemId } : {}) } };
}
export function isChapterList(value: unknown): value is Chapter[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<number>();
  return value.every(c => {
    if (!c || !Number.isSafeInteger(c.number) || c.number < 1 || ids.has(c.number) || typeof c.title !== 'string' || typeof c.body !== 'string' || !['ready', 'development'].includes(c.status)) return false;
    ids.add(c.number); return true;
  });
}
export function defaultPractices(chapters: Chapter[] = CHAPTERS): Practice[] {
  return chapters.flatMap(chapter => {
    const p = extractPracticeMetadata(chapter);
    return p ? [{ id: 'chapter-' + chapter.number, chapter: chapter.number, title: p.exerciseTitle, goal: p.goal, instructions: '', minutes: p.suggestedMinutes, enabled: true }] : [];
  });
}
export async function loadContent(version: 'draft' | 'published'): Promise<Chapter[]> {
  const snap = await bounded(get(ref(database, 'cms/content/' + version)), 12000);
  if (!snap.exists() && version === 'draft') return loadContent('published');
  const data = parse<unknown>(snap.val(), CHAPTERS);
  if (!isChapterList(data)) throw new Error('Некоректний формат контенту');
  return data;
}
export async function storeContent(version: 'draft' | 'published', chapters: Chapter[]) {
  if (!isChapterList(chapters)) throw new Error('Некоректний формат контенту');
  if (version === 'draft') {
    const previous = await loadContent('draft');
    const entry = historyEntry('content', previous);
    await update(ref(database), { 'cms/content/draft': JSON.stringify(chapters), [entry.path]: entry.value });
    return;
  }
  const previous = await loadContent('published');
  const entry = historyEntry('content', previous);
  await update(ref(database), {
    'cms/content/published': JSON.stringify(chapters),
    [entry.path]: entry.value
  });
}
export async function cmsGet<T>(kind: string): Promise<T> {
  const snap = await bounded(get(ref(database, 'cms/' + kind)), 12000);
  if (kind === 'history') {
    const entries = Object.entries(snap.val() ?? {}) as [string, { date: string; kind: HistoryKind; payload: string }][];
    return entries.map(([id, v]) => ({ id, date: v.date, kind: v.kind, count: v.kind === 'content' ? parse<Chapter[]>(v.payload, []).length : 1 }))
      .sort((a, b) => b.date.localeCompare(a.date)) as T;
  }
  if (kind === 'media') return Object.values(snap.val() ?? {}) as T;
  if (kind === 'settings') return parse(snap.val(), siteSettings) as T;
  if (kind === 'practices') return parse<Practice[] | null>(snap.val(), null) as T;
  throw new Error('Неизвестный раздел');
}
export async function cmsPut(kind: string, data: unknown) {
  if (kind !== 'settings' && kind !== 'practices') throw new Error('Неизвестный раздел');
  const previous = await get(ref(database, 'cms/' + kind));
  const entry = historyEntry(kind, parse(previous.val(), null));
  await update(ref(database), { ['cms/' + kind]: JSON.stringify(data), [entry.path]: entry.value });
}
export async function getHistory(id: string): Promise<{ kind: HistoryKind; payload: unknown; itemId?: string }> {
  const snap = await get(ref(database, 'cms/history/' + id));
  const value = snap.val();
  if (!value || !['content', 'practices', 'settings', 'media'].includes(value.kind)) throw new Error('Версия не найдена');
  return { kind: value.kind, payload: parse(value.payload, null), itemId: value.itemId };
}
export async function uploadMedia(file: File): Promise<void> {
  if (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'audio/mpeg', 'audio/wav', 'audio/x-wav'].includes(file.type)) {
    throw new Error('Формат или размер файла не поддерживается');
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file);
  });
  const id = push(ref(database, 'cms/media')).key!;
  const entry = historyEntry('media', null, id);
  await update(ref(database), {
    ['cms/media/' + id]: { id, name: file.name, type: file.type, size: file.size, url: 'cms-media:' + id, data },
    [entry.path]: entry.value
  });
}
export async function deleteMedia(id: string) {
  const previous = await getMedia(id);
  const entry = historyEntry('media', previous, id);
  await update(ref(database), { ['cms/media/' + id]: null, [entry.path]: entry.value });
}
export async function restoreOther(kind: Exclude<HistoryKind, 'content'>, payload: unknown, itemId?: string) {
  if (kind === 'media') {
    if (!itemId) throw new Error('Файл не найден');
    const previous = await getMedia(itemId);
    const entry = historyEntry('media', previous, itemId);
    await update(ref(database), { ['cms/media/' + itemId]: payload ?? null, [entry.path]: entry.value });
  } else {
    const previous = await get(ref(database, 'cms/' + kind));
    const entry = historyEntry(kind, parse(previous.val(), null));
    await update(ref(database), { ['cms/' + kind]: payload === null ? null : JSON.stringify(payload), [entry.path]: entry.value });
  }
}
export async function getMedia(id: string): Promise<MediaItem | null> {
  const snap = await get(ref(database, 'cms/media/' + id)); return snap.exists() ? snap.val() as MediaItem : null;
}
export async function loadSiteContent() {
  const results = await Promise.allSettled([
    bounded(loadContent('published')), bounded(cmsGet<Practice[] | null>('practices')), bounded(cmsGet<SiteSettings>('settings'))
  ]);
  if (results[0].status === 'fulfilled') CHAPTERS.splice(0, CHAPTERS.length, ...results[0].value);
  if (results[1].status === 'fulfilled') publishedPractices = results[1].value;
  if (results[2].status === 'fulfilled') {
    siteSettings = results[2].value;
    document.title = siteSettings.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', siteSettings.description);
  }
}
