import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTERS } from '../data/chapters';
import type { WorkbookState } from '../types/workbook';

const STORAGE_KEY = 'workbook_mvp_v1';

const DEFAULT_STATE: WorkbookState = {
  pages: {},
  reflections: [],
  sessions: [],
  xp: 0,
};

function loadInitialState(): WorkbookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<WorkbookState>;
    return {
      pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      lastChapterNumber:
        typeof parsed.lastChapterNumber === 'number' ? parsed.lastChapterNumber : undefined,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useWorkbookState() {
  const [state, setState] = useState<WorkbookState>(loadInitialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistState = useCallback(
    (updater: (prev: WorkbookState) => WorkbookState) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          showToast(
            'Не вдалося зберегти дані у браузері. Перевірте доступність локального сховища.'
          );
        }
        return next;
      });
    },
    [showToast]
  );

  const touchChapter = useCallback(
    (chapterNumber: number) => {
      persistState((prev) => {
        const key = `ch${chapterNumber}`;
        const existing = prev.pages[key] || {};
        return {
          ...prev,
          lastChapterNumber: chapterNumber,
          pages: {
            ...prev.pages,
            [key]: {
              ...existing,
              lastOpenedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [persistState]
  );

  const setChapterPage = useCallback(
    (chapterNumber: number, nextPage: number, markPageIndexComplete?: number) => {
      let earnedXp = false;
      persistState((prev) => {
        const key = `ch${chapterNumber}`;
        const existing = prev.pages[key] || {};
        const completed = Array.isArray(existing.completedPages)
          ? [...existing.completedPages]
          : [];

        if (
          typeof markPageIndexComplete === 'number' &&
          !completed.includes(markPageIndexComplete)
        ) {
          completed.push(markPageIndexComplete);
          earnedXp = true;
        }

        return {
          ...prev,
          lastChapterNumber: chapterNumber,
          xp: prev.xp + (earnedXp ? 5 : 0),
          pages: {
            ...prev.pages,
            [key]: {
              ...existing,
              page: Math.max(0, nextPage),
              completedPages: completed,
            },
          },
        };
      });
    },
    [persistState]
  );

  const toggleChapterDone = useCallback(
    (chapterNumber: number, currentPageIndex?: number) => {
      let nextDoneState = false;
      persistState((prev) => {
        const key = `ch${chapterNumber}`;
        const existing = prev.pages[key] || {};
        nextDoneState = !existing.chapterDone;
        const completed = Array.isArray(existing.completedPages)
          ? [...existing.completedPages]
          : [];
        let addedXp = 0;

        if (
          nextDoneState &&
          typeof currentPageIndex === 'number' &&
          !completed.includes(currentPageIndex)
        ) {
          completed.push(currentPageIndex);
          addedXp = 5;
        }

        return {
          ...prev,
          xp: prev.xp + addedXp,
          pages: {
            ...prev.pages,
            [key]: {
              ...existing,
              chapterDone: nextDoneState,
              completedPages: completed,
            },
          },
        };
      });
      showToast(
        nextDoneState ? 'Розділ позначено завершеним' : 'Позначку завершення знято'
      );
    },
    [persistState, showToast]
  );

  const saveDraft = useCallback(
    (chapterNumber: number, page: number, draft: string) => {
      persistState((prev) => {
        const key = `ch${chapterNumber}`;
        const existing = prev.pages[key] || {};
        return {
          ...prev,
          pages: {
            ...prev.pages,
            [key]: {
              ...existing,
              page,
              draft,
            },
          },
        };
      });
      showToast('Чернетку збережено');
    },
    [persistState, showToast]
  );

  const saveReflection = useCallback(
    (chapterNumber: number, chapterTitle: string, page: number, text: string): boolean => {
      const trimmed = text.trim();
      if (!trimmed) {
        showToast('Спочатку напишіть кілька слів для рефлексії.');
        return false;
      }

      persistState((prev) => {
        const key = `ch${chapterNumber}`;
        const existing = prev.pages[key] || {};
        return {
          ...prev,
          xp: prev.xp + 5,
          reflections: [
            {
              id: Date.now(),
              date: new Date().toISOString(),
              chapter: chapterNumber,
              title: chapterTitle,
              text: trimmed,
            },
            ...prev.reflections,
          ],
          pages: {
            ...prev.pages,
            [key]: {
              ...existing,
              page,
              draft: '',
            },
          },
        };
      });
      showToast('Рефлексію збережено · +5 XP');
      return true;
    },
    [persistState, showToast]
  );

  const deleteReflection = useCallback(
    (id: number) => {
      persistState((prev) => ({
        ...prev,
        reflections: prev.reflections.filter((entry) => entry.id !== id),
      }));
      showToast('Запис видалено');
    },
    [persistState, showToast]
  );

  const logPracticeSession = useCallback(
    (chapterNumber: number, title: string, durationMinutes: number) => {
      persistState((prev) => ({
        ...prev,
        xp: prev.xp + 5,
        sessions: [
          {
            id: Date.now(),
            date: new Date().toISOString(),
            chapter: chapterNumber,
            title,
            durationMinutes,
          },
          ...prev.sessions,
        ],
      }));
      showToast(`Практику записано (${durationMinutes} хв) · +5 XP`);
    },
    [persistState, showToast]
  );

  const donePagesCount = useMemo(
    () =>
      Object.values(state.pages).reduce(
        (sum, pageState) =>
          sum + (Array.isArray(pageState.completedPages) ? pageState.completedPages.length : 0),
        0
      ),
    [state.pages]
  );

  const readyChaptersCount = useMemo(
    () => CHAPTERS.filter((c) => c.status === 'ready').length,
    []
  );

  const completedReadyChaptersCount = useMemo(
    () =>
      CHAPTERS.filter(
        (c) => c.status === 'ready' && Boolean(state.pages[`ch${c.number}`]?.chapterDone)
      ).length,
    [state.pages]
  );

  const completedAllChaptersCount = useMemo(
    () => CHAPTERS.filter((c) => Boolean(state.pages[`ch${c.number}`]?.chapterDone)).length,
    [state.pages]
  );

  return {
    state,
    toastMessage,
    showToast,
    donePagesCount,
    readyChaptersCount,
    completedReadyChaptersCount,
    completedAllChaptersCount,
    touchChapter,
    setChapterPage,
    toggleChapterDone,
    saveDraft,
    saveReflection,
    deleteReflection,
    logPracticeSession,
  };
}
