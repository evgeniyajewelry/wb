import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onValue, ref, set } from 'firebase/database';
import { CHAPTERS } from '../data/chapters';
import { database } from '../lib/firebase';
import type { WorkbookState } from '../types/workbook';

const LEGACY_STORAGE_KEY = 'workbook_mvp_v1';
const DEFAULT_STATE: WorkbookState = { pages: {}, reflections: [], sessions: [], xp: 0 };

function normalizeState(value: unknown): WorkbookState {
  const parsed = (value && typeof value === 'object' ? value : {}) as Partial<WorkbookState>;
  return {
    pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
    reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
    lastChapterNumber: typeof parsed.lastChapterNumber === 'number' ? parsed.lastChapterNumber : undefined,
  };
}

function readLocalState(uid?: string): WorkbookState {
  try {
    const scoped = uid ? localStorage.getItem(`workbook_mvp_v1_${uid}`) : null;
    const legacy = scoped ? null : localStorage.getItem(LEGACY_STORAGE_KEY);
    return normalizeState(JSON.parse(scoped ?? legacy ?? 'null'));
  } catch {
    return DEFAULT_STATE;
  }
}

export function useWorkbookState(uid: string | null) {
  const [state, setState] = useState<WorkbookState>(DEFAULT_STATE);
  const [loading, setLoading] = useState(Boolean(uid));
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const readyRef = useRef(false);
  const activeUidRef = useRef<string | null>(null);
  const lastSyncedRef = useRef('');

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    readyRef.current = false;
    activeUidRef.current = uid;
    lastSyncedRef.current = '';
    setState(DEFAULT_STATE);
    if (!uid) {
      setState(readLocalState());
      setLoading(false);
      return;
    }
    setLoading(true);
    const progressRef = ref(database, `users/${uid}/progress`);
    const unsubscribe = onValue(progressRef, (snapshot) => {
      if (activeUidRef.current !== uid) return;
      if (snapshot.exists()) {
        const remoteState = normalizeState(snapshot.val());
        const serialized = JSON.stringify(remoteState);
        lastSyncedRef.current = serialized;
        setState(remoteState);
        try { localStorage.setItem(`workbook_mvp_v1_${uid}`, serialized); } catch { /* local backup is optional */ }
      } else {
        const localState = readLocalState(uid);
        const serialized = JSON.stringify(localState);
        setState(localState);
        lastSyncedRef.current = serialized;
        if (serialized !== JSON.stringify(DEFAULT_STATE)) {
          void set(progressRef, localState).then(() => { try { localStorage.removeItem(LEGACY_STORAGE_KEY); } catch { /* migration cleanup is optional */ } }).catch(() => showToast('Не вдалося перенести локальний прогрес у Firebase.'));
        }
        try { localStorage.setItem(`workbook_mvp_v1_${uid}`, serialized); } catch { /* local backup is optional */ }
      }
      readyRef.current = true;
      setLoading(false);
    }, (error) => {
      console.error('Firebase progress read failed:', error);
      readyRef.current = false;
      setLoading(false);
      showToast('Не вдалося завантажити прогрес із Firebase. Перевірте правила доступу до бази.');
    });
    return () => {
      activeUidRef.current = null;
      readyRef.current = false;
      unsubscribe();
    };
  }, [uid, showToast]);

  useEffect(() => {
    if (!uid || !readyRef.current || activeUidRef.current !== uid) return;
    const serialized = JSON.stringify(state);
    if (serialized === lastSyncedRef.current) return;
    const timeout = window.setTimeout(() => {
      const progressRef = ref(database, `users/${uid}/progress`);
      void set(progressRef, state).then(() => {
        lastSyncedRef.current = serialized;
        try { localStorage.setItem(`workbook_mvp_v1_${uid}`, serialized); } catch { /* local backup is optional */ }
      }).catch((error: unknown) => {
        console.error('Firebase progress write failed:', error);
        showToast('Не вдалося зберегти прогрес у хмарі. Перевірте з’єднання та правила Firebase.');
      });
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [state, uid, showToast]);

  const persistState = useCallback((updater: (prev: WorkbookState) => WorkbookState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(uid ? `workbook_mvp_v1_${uid}` : LEGACY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        showToast('Не вдалося створити локальну резервну копію даних.');
      }
      return next;
    });
  }, [uid, showToast]);

  const touchChapter = useCallback((chapterNumber: number) => {
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      return { ...prev, lastChapterNumber: chapterNumber, pages: { ...prev.pages, [key]: { ...existing, lastOpenedAt: new Date().toISOString() } } };
    });
  }, [persistState]);

  const setChapterPage = useCallback((chapterNumber: number, nextPage: number, markPageIndexComplete?: number) => {
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      const completed = Array.isArray(existing.completedPages) ? [...existing.completedPages] : [];
      const earnedXp = typeof markPageIndexComplete === 'number' && !completed.includes(markPageIndexComplete);
      if (earnedXp && typeof markPageIndexComplete === 'number') completed.push(markPageIndexComplete);
      return { ...prev, lastChapterNumber: chapterNumber, xp: prev.xp + (earnedXp ? 5 : 0), pages: { ...prev.pages, [key]: { ...existing, page: Math.max(0, nextPage), completedPages: completed } } };
    });
  }, [persistState]);

  const toggleChapterDone = useCallback((chapterNumber: number, currentPageIndex?: number) => {
    let nextDoneState = false;
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      nextDoneState = !existing.chapterDone;
      const completed = Array.isArray(existing.completedPages) ? [...existing.completedPages] : [];
      let addedXp = 0;
      if (nextDoneState && typeof currentPageIndex === 'number' && !completed.includes(currentPageIndex)) {
        completed.push(currentPageIndex);
        addedXp = 5;
      }
      return { ...prev, xp: prev.xp + addedXp, pages: { ...prev.pages, [key]: { ...existing, chapterDone: nextDoneState, completedPages: completed } } };
    });
    showToast(nextDoneState ? 'Розділ позначено завершеним' : 'Позначку завершення знято');
  }, [persistState, showToast]);

  const completeExercise = useCallback((chapterNumber: number) => {
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      const completedExercises = Array.isArray(existing.completedExercises)
        ? [...existing.completedExercises]
        : [];
      const exerciseId = `chapter-${chapterNumber}-exercise-1`;
      if (completedExercises.includes(exerciseId)) return prev;
      return {
        ...prev,
        pages: {
          ...prev.pages,
          [key]: { ...existing, completedExercises: [...completedExercises, exerciseId] },
        },
      };
    });
    showToast('Вправу позначено виконаною');
  }, [persistState, showToast]);

  const saveDraft = useCallback((chapterNumber: number, page: number, draft: string) => {
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      return { ...prev, pages: { ...prev.pages, [key]: { ...existing, page, draft } } };
    });
    showToast('Чернетку збережено');
  }, [persistState, showToast]);

  const saveReflection = useCallback((chapterNumber: number, chapterTitle: string, page: number, text: string): boolean => {
    const trimmed = text.trim();
    if (!trimmed) { showToast('Спочатку напишіть кілька слів для рефлексії.'); return false; }
    persistState((prev) => {
      const key = `ch${chapterNumber}`;
      const existing = prev.pages[key] || {};
      return {
        ...prev, xp: prev.xp + 5,
        reflections: [{ id: Date.now(), date: new Date().toISOString(), chapter: chapterNumber, title: chapterTitle, text: trimmed }, ...prev.reflections],
        pages: { ...prev.pages, [key]: { ...existing, page, draft: '' } },
      };
    });
    showToast('Рефлексію збережено · +5 XP');
    return true;
  }, [persistState, showToast]);

  const deleteReflection = useCallback((id: number) => {
    persistState((prev) => ({ ...prev, reflections: prev.reflections.filter((entry) => entry.id !== id) }));
    showToast('Запис видалено');
  }, [persistState, showToast]);

  const logPracticeSession = useCallback((chapterNumber: number, title: string, durationMinutes: number) => {
    persistState((prev) => ({
      ...prev, xp: prev.xp + 5,
      sessions: [{ id: Date.now(), date: new Date().toISOString(), chapter: chapterNumber, title, durationMinutes }, ...prev.sessions],
    }));
    showToast(`Практику записано (${durationMinutes} хв) · +5 XP`);
  }, [persistState, showToast]);

  const donePagesCount = useMemo(() => Object.values(state.pages).reduce(
    (sum, pageState) => sum + (Array.isArray(pageState.completedPages) ? pageState.completedPages.length : 0), 0
  ), [state.pages]);
  const readyChaptersCount = useMemo(() => CHAPTERS.filter((c) => c.status === 'ready').length, []);
  const completedReadyChaptersCount = useMemo(() => CHAPTERS.filter(
    (c) => c.status === 'ready' && Boolean(state.pages[`ch${c.number}`]?.chapterDone)
  ).length, [state.pages]);
  const completedAllChaptersCount = useMemo(() => CHAPTERS.filter(
    (c) => Boolean(state.pages[`ch${c.number}`]?.chapterDone)
  ).length, [state.pages]);

  return {
    state, loading, toastMessage, showToast, donePagesCount, readyChaptersCount,
    completedReadyChaptersCount, completedAllChaptersCount, touchChapter, setChapterPage,
    toggleChapterDone, completeExercise, saveDraft, saveReflection, deleteReflection, logPracticeSession,
  };
}
