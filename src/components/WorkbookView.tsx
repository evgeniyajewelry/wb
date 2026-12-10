import { useMemo, useState } from 'react';
import { ArrowRight, Check, Search } from 'lucide-react';
import { CHAPTERS, getChapterExcerpt, getChapterPageCount } from '../data/chapters';
import { ReviewsSection } from './ReviewsSection';
import type { ChapterFilter, WorkbookState } from '../types/workbook';

interface WorkbookViewProps {
  state: WorkbookState;
  onOpenChapter: (chapterNumber: number) => void;
  user: { uid: string; displayName: string | null } | null;
  hasCompletedExercise: boolean;
  onGoToAccount: () => void;
}

export function WorkbookView({ state, onOpenChapter, user, hasCompletedExercise, onGoToAccount }: WorkbookViewProps) {
  const [filter, setFilter] = useState<ChapterFilter>('all');
  const [query, setQuery] = useState('');

  const readyCount = useMemo(
    () => CHAPTERS.filter((c) => c.status === 'ready').length,
    []
  );
  const devCount = CHAPTERS.length - readyCount;

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHAPTERS.filter((chapter) => {
      if (filter !== 'all' && chapter.status !== filter) return false;
      if (!q) return true;
      return (
        chapter.title.toLowerCase().includes(q) ||
        chapter.body.toLowerCase().includes(q) ||
        String(chapter.number).includes(q)
      );
    });
  }, [filter, query]);

  return (
    <div className="space-y-7">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-line">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">
            Бібліотека
          </p>
          <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">
            Воркбук «Підсвідомість може все»
          </h1>
          <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-[60ch]">
            Вільний доступ до всіх розділів. Обирай власний темп і порядок.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Segmented filter tabs (interactive button controls) */}
          <div
            role="tablist"
            aria-label="Фільтр розділів"
            className="flex sm:inline-flex items-center p-1 rounded-lg bg-parchment border border-line overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-paper text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Усі ({CHAPTERS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'ready'}
              onClick={() => setFilter('ready')}
              className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'ready'
                  ? 'bg-paper text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Доступні ({readyCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'development'}
              onClick={() => setFilter('development')}
              className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'development'
                  ? 'bg-paper text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              На доопрацюванні ({devCount})
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.8}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук розділу…"
              aria-label="Пошук розділу за назвою або текстом"
              className="w-full sm:w-52 pl-9 pr-3 py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg bg-paper border border-line text-ink placeholder:text-ink-muted/75 focus:outline-none focus:border-sage"
            />
          </div>
        </div>
      </div>

      {/* Chapters Grid */}
      {filteredChapters.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-10 text-center">
          <p className="font-serif text-2xl text-ink">Нічого не знайдено</p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Спробуйте змінити фільтр або пошуковий запит.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-sage text-white hover:bg-sage-hover transition-colors cursor-pointer"
          >
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChapters.map((chapter) => {
            const saved = state.pages[`ch${chapter.number}`];
            const isDone = Boolean(saved?.chapterDone);
            const isDev = chapter.status === 'development';
            const totalPages = getChapterPageCount(chapter);
            const donePages = Array.isArray(saved?.completedPages)
              ? saved.completedPages.length
              : 0;
            const reflectionCount = state.reflections.filter(
              (r) => r.chapter === chapter.number
            ).length;

            return (
              <button
                key={chapter.number}
                type="button"
                onClick={() => onOpenChapter(chapter.number)}
                className="group text-left bg-paper border border-line hover:border-sage/60 rounded-xl p-6 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <div>
                  {/* Unboxed editorial metadata line (zero-pill discipline) */}
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums font-medium text-ink">
                        {String(chapter.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={isDev ? 'text-amber-warm' : 'text-sage-ink'}>
                        {isDev ? 'На доопрацюванні' : 'Доступний'}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums">
                      {totalPages} {totalPages === 1 ? 'стор.' : 'стор.'}
                    </span>
                  </div>

                  <h2 className="mt-3 font-serif text-[22px] font-semibold text-ink leading-snug group-hover:text-sage transition-colors">
                    {chapter.title}
                  </h2>

                  <p className="mt-2.5 text-sm text-ink-muted leading-relaxed line-clamp-2">
                    {getChapterExcerpt(chapter)}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-line/80 flex items-center justify-between gap-3 text-xs">
                  {isDone ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-sage-ink">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                      <span>Завершено</span>
                    </span>
                  ) : donePages > 0 || reflectionCount > 0 ? (
                    <span className="text-ink-muted tabular-nums">
                      {donePages > 0 ? `Прочитано ${donePages}/${totalPages}` : ''}
                      {donePages > 0 && reflectionCount > 0 ? ' · ' : ''}
                      {reflectionCount > 0 ? `Нотаток: ${reflectionCount}` : ''}
                    </span>
                  ) : (
                    <span className="text-ink-muted">Відкрити розділ</span>
                  )}

                  <ArrowRight
                    className="w-4 h-4 text-ink-muted group-hover:text-sage group-hover:translate-x-0.5 transition-all shrink-0"
                    strokeWidth={1.8}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
      <div className="pt-8 border-t border-line">
        <ReviewsSection workbookId="workbook-1" workbookTitle="Підсвідомість може все" user={user} hasCompletedExercise={hasCompletedExercise} onGoToAccount={onGoToAccount} />
      </div>
    </div>
  );
}
