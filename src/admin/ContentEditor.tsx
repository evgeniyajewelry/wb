import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bold, ExternalLink, Eye, Heading, History, Italic, List, ListOrdered, Pencil, Plus, Trash2 } from 'lucide-react';
import { ChapterContent } from '../components/ChapterContent';
import { CHAPTERS, getChapterParagraphs, PARAGRAPHS_PER_PAGE } from '../data/chapters';
import { isChapterList } from '../lib/content';
import type { Chapter } from '../types/workbook';
import { api, ApiError } from './api';

interface HistoryEntry { id: string; savedAt: number; count: number }

const BACKUP_KEY = 'sensum-admin-content-backup';
const BUILT_IN: Chapter[] = CHAPTERS.map((chapter) => ({ ...chapter }));
const fieldClass = 'mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-base font-normal text-ink outline-none focus:border-sage';
const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-50';

const formatDate = (value: number) => new Date(value).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' });
/** Порівнюємо лише те, що зберігає сервер, щоб зайві пробіли не вважалися зміною. */
const serialize = (chapters: Chapter[]) => JSON.stringify(chapters.map(({ number, title, body, status }) => [number, title.trim(), body.trim(), status]));

function removeBackup() {
  try { localStorage.removeItem(BACKUP_KEY); } catch { /* копія необов'язкова */ }
}

function Preview({ chapter }: { chapter: Chapter }) {
  const paragraphs = getChapterParagraphs(chapter);
  const pages = Array.from({ length: Math.ceil(paragraphs.length / PARAGRAPHS_PER_PAGE) }, (_, i) => paragraphs.slice(i * PARAGRAPHS_PER_PAGE, (i + 1) * PARAGRAPHS_PER_PAGE));
  return (
    <div className="mt-2 rounded-xl border border-line p-5">
      <h3 className="font-serif text-3xl font-semibold">{chapter.title}</h3>
      {pages.map((page, i) => (
        <section key={i} className="mt-5">
          <p className="mb-4 border-b border-line pb-1 text-xs text-ink-muted">Сторінка {i + 1} з {pages.length}</p>
          <ChapterContent paragraphs={page} isFirstPage={i === 0} />
        </section>
      ))}
    </div>
  );
}

export function ContentEditor({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [savedDraft, setSavedDraft] = useState('');
  const [published, setPublished] = useState('');
  const [revision, setRevision] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState(1);
  const [preview, setPreview] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);

  const current = chapters?.find((chapter) => chapter.number === selected) ?? null;
  const serialized = useMemo(() => (chapters ? serialize(chapters) : ''), [chapters]);
  const dirty = chapters !== null && serialized !== savedDraft;
  const unpublished = chapters !== null && serialized !== published;

  const handleError = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) onSessionExpired();
    else setError(e instanceof Error ? e.message : 'Сталася помилка.');
  }, [onSessionExpired]);

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const result = await api('/api/admin/content');
      const live: Chapter[] = result.published ?? BUILT_IN;
      const draft: Chapter[] = result.draft ?? live;
      let next = draft;
      try {
        const backup = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? 'null');
        if (isChapterList(backup) && serialize(backup) !== serialize(draft)) {
          next = backup;
          setNotice('Відновлено зміни, які ви не встигли зберегти.');
        }
      } catch { /* копія необов'язкова */ }
      setPublished(serialize(live));
      setSavedDraft(serialize(draft));
      setRevision(result.revision);
      setHistory(result.history);
      setChapters(next);
    } catch (e) { handleError(e); }
    finally { setBusy(false); }
  }, [handleError]);

  useEffect(() => { void load(); }, [load]);

  // Незбережений текст переживає закриття вкладки та завершення сесії.
  useEffect(() => {
    if (!chapters) return;
    if (!dirty) { removeBackup(); return; }
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(chapters)); } catch { /* копія необов'язкова */ }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [chapters, dirty]);

  function patch(change: Partial<Chapter>) {
    setNotice('');
    setChapters((list) => list && list.map((chapter) => (chapter.number === selected ? { ...chapter, ...change } : chapter)));
  }

  function add() {
    if (!chapters) return;
    const number = chapters.length + 1;
    setChapters([...chapters, { number, title: 'Новий розділ', body: '', status: 'development' }]);
    setSelected(number); setPreview(false); setNotice('');
  }

  function removeLast() {
    if (!chapters || !current || !window.confirm(`Видалити розділ ${current.number} «${current.title}»?`)) return;
    setChapters(chapters.slice(0, -1)); setSelected(chapters.length - 1); setNotice('');
  }

  /** Обгортає виділене або додає позначку на початок кожного виділеного рядка. */
  function format(kind: 'bold' | 'italic' | 'heading' | 'list' | 'ordered') {
    const field = textRef.current;
    if (!field || !current) return;
    const value = current.body;
    let start = field.selectionStart;
    let end = field.selectionEnd;
    let replacement: string;
    if (kind === 'bold' || kind === 'italic') {
      const mark = kind === 'bold' ? '**' : '*';
      replacement = `${mark}${value.slice(start, end).trim() || 'текст'}${mark}`;
    } else {
      start = value.lastIndexOf('\n', start - 1) + 1;
      const lineEnd = value.indexOf('\n', end);
      end = lineEnd === -1 ? value.length : lineEnd;
      const lines = value.slice(start, end).split('\n').filter((line) => line.trim());
      if (!lines.length) lines.push(kind === 'heading' ? 'Заголовок' : 'пункт');
      replacement = kind === 'heading'
        ? lines.map((line) => `**${line.replace(/\*\*/g, '').trim()}**`).join('\n\n')
        : lines.map((line, i) => (kind === 'list' ? '- ' : `${i + 1}. `) + line.replace(/^(-|\d+\.)\s+/, '')).join('\n');
      const before = value.slice(0, start).replace(/\n+$/, '');
      const after = value.slice(end).replace(/^\n+/, '');
      const body = (before ? before + '\n\n' : '') + replacement + (after ? '\n\n' + after : '');
      const from = before ? before.length + 2 : 0;
      patch({ body });
      requestAnimationFrame(() => { field.focus(); field.setSelectionRange(from, from + replacement.length); });
      return;
    }
    patch({ body: value.slice(0, start) + replacement + value.slice(end) });
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start, start + replacement.length); });
  }

  async function submit(action: 'save' | 'publish') {
    if (!chapters || (action === 'publish' && !window.confirm('Опублікувати всі зміни на сайті? Їх одразу побачать читачі.'))) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await api('/api/admin/content', { action, chapters, revision });
      setRevision(result.revision);
      setChapters(result.chapters);
      setSavedDraft(serialize(result.chapters));
      if (action === 'publish') {
        setPublished(serialize(result.chapters));
        setHistory((list) => [result.history, ...list].slice(0, 20));
        // Перевіряємо саме те, що отримують читачі.
        const live = await fetch('/api/content', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
        if (isChapterList(live?.chapters) && serialize(live.chapters) === serialize(result.chapters)) setNotice('Опубліковано: нова версія вже на сайті. Оновіть сторінку сайту, щоб її побачити.');
        else setError('Версію збережено, але сайт поки віддає стару. Зачекайте хвилину й оновіть сайт. Якщо не допоможе, перевірте в логах Vercel запит /api/content.');
      } else setNotice('Чернетку збережено. Її бачите лише ви: щоб зміни з’явилися на сайті, натисніть «Опублікувати».');
    } catch (e) { handleError(e); }
    finally { setBusy(false); }
  }

  async function restore(id: string | null) {
    if (dirty && !window.confirm('Незбережені зміни буде замінено. Продовжити?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const next: Chapter[] = id ? (await api(`/api/admin/content?version=${encodeURIComponent(id)}`)).chapters : BUILT_IN.map((chapter) => ({ ...chapter }));
      setChapters(next); setSelected(1); setHistoryOpen(false);
      setNotice('Версію відкрито в редакторі. Щоб повернути її на сайт, натисніть «Опублікувати».');
    } catch (e) { handleError(e); }
    finally { setBusy(false); }
  }

  if (!chapters || !current) {
    return error
      ? <div className="space-y-3"><p role="alert" className="rounded-xl bg-danger-surface p-3 text-sm text-danger">{error}</p><button type="button" onClick={() => void load()} className={buttonClass}>Спробувати ще раз</button></div>
      : <p className="py-8 text-center text-sm text-ink-muted">Завантажуємо контент…</p>;
  }

  const tools = [
    { kind: 'heading', label: 'Заголовок', icon: Heading }, { kind: 'bold', label: 'Жирний', icon: Bold },
    { kind: 'italic', label: 'Курсив', icon: Italic }, { kind: 'list', label: 'Список', icon: List },
    { kind: 'ordered', label: 'Нумерований список', icon: ListOrdered },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Воркбук «Підсвідомість може все»</h2>
          <p className={`text-sm ${unpublished ? 'font-semibold text-amber-warm' : 'text-ink-muted'}`}>{dirty ? 'Є незбережені зміни' : unpublished ? 'Чернетку збережено, але НЕ опубліковано: на сайті попередня версія' : 'Усі зміни опубліковано'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/#/workbook-1" target="_blank" rel="noreferrer" className={buttonClass}><ExternalLink className="h-4 w-4" /> Сайт</a>
          <button type="button" aria-expanded={historyOpen} onClick={() => setHistoryOpen((open) => !open)} className={buttonClass}><History className="h-4 w-4" /> Історія</button>
          <button type="button" disabled={busy || !dirty} onClick={() => void submit('save')} className={buttonClass}>Зберегти чернетку</button>
          <button type="button" disabled={busy || !unpublished} onClick={() => void submit('publish')} className="inline-flex min-h-11 items-center rounded-lg bg-sage px-4 text-sm font-semibold text-paper hover:bg-sage-hover disabled:opacity-50">{busy ? 'Зачекайте…' : 'Опублікувати'}</button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-danger-surface p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-sage-tint p-3 text-sm text-sage-ink">{notice}</p>}

      {historyOpen && (
        <ul className="divide-y divide-line rounded-xl border border-line px-4">
          {[...history.map((entry) => ({ id: entry.id as string | null, label: formatDate(entry.savedAt), count: entry.count })), { id: null, label: 'Початкова версія сайту', count: BUILT_IN.length }].map((entry) => (
            <li key={entry.id ?? 'initial'} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>{entry.label} <span className="text-ink-muted">· розділів: {entry.count}</span></span>
              <button type="button" disabled={busy} onClick={() => void restore(entry.id)} className="min-h-11 font-semibold text-sage hover:text-sage-hover disabled:opacity-50">Відкрити в редакторі</button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-6 md:grid-cols-[250px_minmax(0,1fr)]">
        <div>
          <label className="block text-sm font-medium md:hidden">Розділ
            <select value={selected} onChange={(event) => setSelected(Number(event.target.value))} className={fieldClass}>
              {chapters.map((chapter) => <option key={chapter.number} value={chapter.number}>{chapter.number}. {chapter.title}</option>)}
            </select>
          </label>
          <nav aria-label="Розділи воркбука" className="hidden max-h-[640px] space-y-1 overflow-y-auto md:block">
            {chapters.map((chapter) => (
              <button key={chapter.number} type="button" aria-current={chapter.number === selected ? 'true' : undefined} onClick={() => setSelected(chapter.number)} className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm ${chapter.number === selected ? 'bg-sage-tint font-semibold text-sage-ink' : 'hover:bg-canvas'}`}>
                <span className="break-words">{chapter.number}. {chapter.title || 'Без назви'}</span>
                {chapter.status === 'development' && <span className="block text-xs font-normal text-amber-warm">На доопрацюванні</span>}
              </button>
            ))}
          </nav>
          <button type="button" onClick={add} className={`${buttonClass} mt-3 w-full`}><Plus className="h-4 w-4" /> Додати розділ</button>
        </div>

        <div className="min-w-0 space-y-5">
          <label className="block text-sm font-medium">Назва розділу {current.number}
            <input value={current.title} maxLength={200} onChange={(event) => patch({ title: event.target.value })} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium">Статус
            <select value={current.status} onChange={(event) => patch({ status: event.target.value as Chapter['status'] })} className={fieldClass}>
              <option value="ready">Доступний</option>
              <option value="development">На доопрацюванні</option>
            </select>
          </label>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium" id="chapter-body-label">Текст</span>
              <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sage hover:text-sage-hover">
                {preview ? <><Pencil className="h-4 w-4" /> Редагувати</> : <><Eye className="h-4 w-4" /> Як на сайті</>}
              </button>
            </div>
            {preview ? <Preview chapter={current} /> : <>
              <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Форматування">
                {tools.map(({ kind, label, icon: Icon }) => (
                  <button key={kind} type="button" title={label} aria-label={label} onClick={() => format(kind)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><Icon className="h-4 w-4" /></button>
                ))}
              </div>
              <textarea ref={textRef} aria-labelledby="chapter-body-label" value={current.body} maxLength={100000} rows={20} onChange={(event) => patch({ body: event.target.value })} className={`${fieldClass} leading-relaxed`} />
              <p className="mt-2 text-xs text-ink-muted">Порожній рядок починає новий абзац. Кожні {PARAGRAPHS_PER_PAGE} абзаців — нова сторінка. Щоб вправа з’явилася у «Практиках», додайте в текст рядок зі словом «Вправа».</p>
            </>}
          </div>
          {current.number === chapters.length && chapters.length > 1 && (
            <button type="button" onClick={removeLast} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-danger"><Trash2 className="h-4 w-4" /> Видалити останній розділ</button>
          )}
        </div>
      </div>
    </div>
  );
}
