import { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import type { ReflectionEntry } from '../types/workbook';

interface ReflectionsViewProps {
  reflections: ReflectionEntry[];
  onDeleteReflection: (id: number) => void;
  onOpenChapter: (chapterNumber: number) => void;
  onGoToWorkbook: () => void;
}

export function ReflectionsView({
  reflections,
  onDeleteReflection,
  onOpenChapter,
  onGoToWorkbook,
}: ReflectionsViewProps) {
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const chaptersWithNotes = useMemo(() => {
    const nums = Array.from(new Set(reflections.map((r) => r.chapter))).sort(
      (a, b) => a - b
    );
    return nums.map((num) => ({
      number: num,
      title: CHAPTERS.find((c) => c.number === num)?.title || `Розділ ${num}`,
    }));
  }, [reflections]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reflections.filter((entry) => {
      if (chapterFilter !== 'all' && String(entry.chapter) !== chapterFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.text.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q)
      );
    });
  }, [reflections, chapterFilter, search]);

  return (
    <div className="space-y-7">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-line">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">
            Особисті записи
          </p>
          <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">
            Мої рефлексії
          </h1>
          <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-[60ch]">
            Твої думки зберігаються лише в локальному сховищі цього браузера.
          </p>
        </div>

        {reflections.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              aria-label="Фільтр за розділом"
              className="px-3 py-2 text-sm rounded-lg bg-paper border border-line text-ink focus:outline-none focus:border-sage min-h-[40px]"
            >
              <option value="all">Усі розділи ({reflections.length})</option>
              {chaptersWithNotes.map((ch) => (
                <option key={ch.number} value={String(ch.number)}>
                  Розділ {ch.number}: {ch.title}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Пошук у нотатках…"
                aria-label="Пошук у нотатках"
                className="w-full sm:w-52 pl-9 pr-3 py-2 text-sm rounded-lg bg-paper border border-line text-ink placeholder:text-ink-muted/75 focus:outline-none focus:border-sage min-h-[40px]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Reflections List */}
      {reflections.length === 0 ? (
        <div className="bg-paper border border-line rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-2xl text-ink">
            Тут з’являтимуться твої збережені рефлексії
          </p>
          <p className="text-sm text-ink-muted max-w-[46ch] mx-auto">
            Відкрий будь-який розділ воркбуку, прочитай матеріал і занотуй власні
            спостереження в блоці «Твоя рефлексія».
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToWorkbook}
              className="px-5 py-2.5 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium transition-colors min-h-[44px] cursor-pointer"
            >
              Перейти до воркбуку
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-8 text-center">
          <p className="text-sm text-ink-muted">
            За обраним фільтром записів не знайдено.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const isConfirming = confirmDeleteId === entry.id;

            return (
              <article
                key={entry.id}
                className="bg-paper border border-line rounded-xl p-6 sm:p-7"
              >
                {/* Unboxed metadata header */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-sage-ink tabular-nums">
                      Розділ {String(entry.chapter).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(entry.date).toLocaleString('uk-UA')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenChapter(entry.chapter)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:text-sage-hover transition-colors cursor-pointer"
                  >
                    <span>До розділу</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </button>
                </div>

                <h2 className="mt-2 font-serif text-2xl font-semibold text-ink">
                  {entry.title}
                </h2>

                <p className="mt-3 text-base text-ink whitespace-pre-wrap leading-relaxed max-w-[70ch]">
                  {entry.text}
                </p>

                <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-end gap-2">
                  {isConfirming ? (
                    <>
                      <span className="text-xs text-ink-muted mr-2">
                        Видалити цей запис?
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg bg-parchment hover:bg-line text-ink text-xs font-medium transition-colors min-h-[36px] cursor-pointer"
                      >
                        Скасувати
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteReflection(entry.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-danger text-white hover:opacity-90 text-xs font-medium transition-opacity min-h-[36px] cursor-pointer"
                      >
                        Так, видалити
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-danger-surface text-danger hover:bg-danger/15 text-xs font-medium transition-colors min-h-[36px] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Видалити запис</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
