import { useEffect, useMemo, useRef, useState, type TouchEvent as ReactTouchEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import {
  CHAPTERS,
  PARAGRAPHS_PER_PAGE,
  extractPracticeMetadata,
  getChapterParagraphs,
} from '../data/chapters';
import type { Chapter, WorkbookState } from '../types/workbook';
import { ChapterContent } from './ChapterContent';

interface ReaderViewProps {
  chapter: Chapter;
  state: WorkbookState;
  onBackToWorkbook: () => void;
  onOpenChapter: (chapterNumber: number) => void;
  onPageChange: (
    chapterNumber: number,
    nextPage: number,
    markPageIndexComplete?: number
  ) => void;
  onToggleChapterDone: (chapterNumber: number, currentPageIndex?: number) => void;
  onCompleteExercise: (chapterNumber: number) => void;
  onSaveDraft: (chapterNumber: number, page: number, draft: string) => void;
  onSaveReflection: (
    chapterNumber: number,
    chapterTitle: string,
    page: number,
    text: string
  ) => boolean;
  onLogSession: (chapterNumber: number, title: string, durationMinutes: number) => void;
}

export function ReaderView({
  chapter,
  state,
  onBackToWorkbook,
  onOpenChapter,
  onPageChange,
  onToggleChapterDone,
  onCompleteExercise,
  onSaveDraft,
  onSaveReflection,
  onLogSession,
}: ReaderViewProps) {
  const pageKey = `ch${chapter.number}`;
  const saved = state.pages[pageKey] || {};
  const paragraphs = useMemo(() => getChapterParagraphs(chapter), [chapter]);
  const pageCount = Math.max(1, Math.ceil(paragraphs.length / PARAGRAPHS_PER_PAGE));
  const currentPage = Math.min(saved.page || 0, pageCount - 1);

  const slice = useMemo(
    () =>
      paragraphs.slice(
        currentPage * PARAGRAPHS_PER_PAGE,
        (currentPage + 1) * PARAGRAPHS_PER_PAGE
      ),
    [paragraphs, currentPage]
  );

  const practiceMeta = useMemo(() => extractPracticeMetadata(chapter), [chapter]);

  const [reflectionInput, setReflectionInput] = useState(saved.draft || '');
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(
    (practiceMeta?.suggestedMinutes ?? 5) * 60
  );
  const [timerRunning, setTimerRunning] = useState(false);

  // Sync draft when switching chapters
  useEffect(() => {
    setReflectionInput(state.pages[`ch${chapter.number}`]?.draft || '');
    setTimerRunning(false);
    setTimerOpen(false);
    setTimerSecondsLeft((practiceMeta?.suggestedMinutes ?? 5) * 60);
  }, [chapter.number, practiceMeta?.suggestedMinutes]);

  // Warn before unloading if reflection textarea has unsaved input
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        document.activeElement?.id === 'reflectionText' &&
        reflectionInput.trim().length > 0
      ) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [reflectionInput]);

  // Countdown interval when practice timer is running
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          onLogSession(
            chapter.number,
            practiceMeta?.exerciseTitle || chapter.title,
            practiceMeta?.suggestedMinutes ?? 5
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, chapter.number, chapter.title, practiceMeta, onLogSession]);

  const isDev = chapter.status === 'development';
  const progressPct = ((currentPage + 1) / pageCount) * 100;
  const chapterReflections = state.reflections.filter(
    (r) => r.chapter === chapter.number
  );

  const prevChapter = CHAPTERS.find((c) => c.number === chapter.number - 1);
  const nextChapter = CHAPTERS.find((c) => c.number === chapter.number + 1);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleNextPage = () => {
    if (currentPage < pageCount - 1) {
      onPageChange(chapter.number, currentPage + 1, currentPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);

  const handleTouchStart = (event: ReactTouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
  };

  const handleTouchEnd = (event: ReactTouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    if (window.getSelection()?.toString()) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Date.now() - start.t > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (dx < 0) handleNextPage();
    else handlePrevPage();
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      onPageChange(chapter.number, currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveReflection = () => {
    const ok = onSaveReflection(
      chapter.number,
      chapter.title,
      currentPage,
      reflectionInput
    );
    if (ok) {
      setReflectionInput('');
    }
  };

  return (
    <div className="max-w-[820px] mx-auto space-y-6">
      {/* Top Breadcrumb & Practice Timer Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToWorkbook}
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
          <span>Усі розділи</span>
        </button>

        {practiceMeta && (
          <button
            type="button"
            onClick={() => setTimerOpen((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
              timerOpen || timerRunning
                ? 'bg-sage-tint border-sage/30 text-sage-ink'
                : 'bg-paper border-line text-ink hover:border-sage/50'
            }`}
          >
            <Timer className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>
              {timerRunning
                ? `Таймер: ${formatTimer(timerSecondsLeft)}`
                : `Таймер практики · ${practiceMeta.suggestedMinutes} хв`}
            </span>
          </button>
        )}
      </div>

      {/* Chapter Title & Progress */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <span className="font-mono tabular-nums font-medium text-ink">
            Розділ {String(chapter.number).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span className={isDev ? 'text-amber-warm' : 'text-sage-ink'}>
            {isDev ? 'На доопрацюванні' : 'Доступний'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            Цифрова сторінка {currentPage + 1} із {pageCount}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-[42px] font-semibold text-ink leading-[1.12]">
          {chapter.title}
        </h1>

        <div
          className="h-1.5 w-full rounded-full bg-parchment overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(progressPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Прогрес читання розділу"
        >
          <div
            className="h-full bg-sage transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Optional Practice Timer Drawer */}
      {practiceMeta && timerOpen && (
        <section className="bg-paper border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-ink-muted">
              Таймер для практики · Рекомендовано: {practiceMeta.durationLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-medium text-ink tabular-nums">
              {formatTimer(timerSecondsLeft)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (timerSecondsLeft === 0) {
                  setTimerSecondsLeft(practiceMeta.suggestedMinutes * 60);
                }
                setTimerRunning((r) => !r);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium transition-colors min-h-[40px] cursor-pointer"
            >
              {timerRunning ? (
                <>
                  <Pause className="w-4 h-4" strokeWidth={1.8} />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" strokeWidth={1.8} />
                  <span>Старт</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSecondsLeft(practiceMeta.suggestedMinutes * 60);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-parchment hover:bg-line text-ink text-sm transition-colors min-h-[40px] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Скинути</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                onLogSession(
                  chapter.number,
                  practiceMeta.exerciseTitle,
                  practiceMeta.suggestedMinutes
                );
              }}
              className="px-3.5 py-2 rounded-lg border border-line hover:border-sage text-ink text-xs font-medium transition-colors min-h-[40px] cursor-pointer"
            >
              Записати практику
            </button>
          </div>
        </section>
      )}

      {/* Development Status Notice */}
      {isDev && (
        <div className="rounded-xl bg-amber-surface border border-[#E6DAC4] px-5 py-3.5 text-sm text-amber-warm leading-relaxed">
          Цей матеріал ще потребує доопрацювання або повного цифрового розбиття. Доступний
          вміст наведено без вигадування відсутніх частин.
        </div>
      )}

      {practiceMeta && (
        <section className="rounded-xl border border-line bg-paper p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">Практична вправа</p>
            <p className="mt-1 text-xs text-ink-muted">Після виконання вправи познач її, щоб відкрити можливість залишити відгук про воркбук.</p>
          </div>
          <button
            type="button"
            onClick={() => onCompleteExercise(chapter.number)}
            disabled={(saved.completedExercises ?? []).includes(`chapter-${chapter.number}-exercise-1`)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sage px-4 py-2.5 min-h-[44px] text-sm font-medium text-white hover:bg-sage-hover disabled:bg-sage-tint disabled:text-sage-ink disabled:cursor-default"
          >
            <CheckCircle2 className="h-4 w-4" />
            {(saved.completedExercises ?? []).includes(`chapter-${chapter.number}-exercise-1`) ? 'Вправу виконано' : 'Я виконав(-ла) вправу'}
          </button>
        </section>
      )}

      {/* Main Reading Sheet */}
      <article
        className="bg-paper border border-line rounded-2xl px-5 py-6 sm:p-10"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <ChapterContent paragraphs={slice} isFirstPage={currentPage === 0} />

        {/* Pagination Controls */}
        <div className="mt-8 sm:mt-9 pt-5 sm:pt-6 border-t border-line flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <p className="sm:hidden text-center text-xs text-ink-muted tabular-nums">
            Сторінка {currentPage + 1} із {pageCount}{pageCount > 1 ? ' · гортай свайпом' : ''}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={handlePrevPage}
              aria-label="Попередня сторінка"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-line bg-paper text-sm font-medium text-ink hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-[44px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
              <span>Назад</span>
            </button>
            <button
              type="button"
              disabled={currentPage >= pageCount - 1}
              onClick={handleNextPage}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-[44px] cursor-pointer"
            >
              <span>Наступна сторінка</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleChapterDone(chapter.number, currentPage)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] cursor-pointer ${
              saved.chapterDone
                ? 'bg-sage-tint text-sage-ink border border-sage/30 hover:bg-sage-tint/80'
                : 'bg-parchment text-ink hover:bg-line'
            }`}
          >
            {saved.chapterDone && <Check className="w-4 h-4" strokeWidth={2.2} />}
            <span>
              {saved.chapterDone
                ? 'Розділ завершено'
                : 'Позначити розділ завершеним'}
            </span>
          </button>
        </div>
      </article>

      {/* Reflection Composer */}
      <section className="bg-paper border border-line rounded-2xl px-5 py-6 sm:p-8">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Твоя рефлексія
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Можеш занотувати думки, запитання або власні висновки до цього матеріалу.
        </p>

        <textarea
          id="reflectionText"
          value={reflectionInput}
          onChange={(e) => setReflectionInput(e.target.value)}
          placeholder="Що я помітила? Що для мене важливо? Який висновок хочу зберегти?"
          rows={4}
          className="mt-4 w-full rounded-xl border border-line bg-canvas/50 px-4 py-3 text-sm sm:text-base text-ink placeholder:text-ink-muted/75 focus:outline-none focus:border-sage focus:bg-paper transition-colors resize-y"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveReflection}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            Зберегти рефлексію
          </button>
          <button
            type="button"
            onClick={() => onSaveDraft(chapter.number, currentPage, reflectionInput)}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-parchment hover:bg-line text-ink text-sm font-medium transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            Зберегти чернетку
          </button>
        </div>

        {chapterReflections.length > 0 && (
          <div className="mt-7 pt-6 border-t border-line space-y-4">
            <p className="text-xs font-medium text-ink-muted tabular-nums">
              Записи до цього розділу ({chapterReflections.length})
            </p>
            <div className="divide-y divide-line">
              {chapterReflections.slice(0, 3).map((entry) => (
                <div key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs text-ink-muted tabular-nums">
                    {new Date(entry.date).toLocaleString('uk-UA')}
                  </p>
                  <p className="mt-1 text-sm text-ink whitespace-pre-wrap leading-relaxed">
                    {entry.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Chapter-to-Chapter Navigation */}
      <nav
        aria-label="Перехід між розділами"
        className="flex items-center justify-between gap-4 pt-2"
      >
        {prevChapter ? (
          <button
            type="button"
            onClick={() => onOpenChapter(prevChapter.number)}
            className="inline-flex items-center gap-2 min-h-11 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span className="truncate max-w-[34vw] sm:max-w-xs">
              Розділ {prevChapter.number}: {prevChapter.title}
            </span>
          </button>
        ) : (
          <span />
        )}

        {nextChapter ? (
          <button
            type="button"
            onClick={() => onOpenChapter(nextChapter.number)}
            className="inline-flex items-center gap-2 min-h-11 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer text-right"
          >
            <span className="truncate max-w-[34vw] sm:max-w-xs">
              Розділ {nextChapter.number}: {nextChapter.title}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          </button>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
