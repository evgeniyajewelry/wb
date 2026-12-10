export type ChapterStatus = 'ready' | 'development';

export interface Chapter {
  number: number;
  title: string;
  body: string;
  status: ChapterStatus;
}

export interface ChapterPageState {
  page?: number;
  completedPages?: number[];
  completedExercises?: string[];
  draft?: string;
  chapterDone?: boolean;
  lastOpenedAt?: string;
}

export interface ReflectionEntry {
  id: number;
  date: string;
  chapter: number;
  title: string;
  text: string;
}

export interface PracticeSession {
  id: number;
  date: string;
  chapter: number;
  title: string;
  durationMinutes: number;
}

export interface WorkbookState {
  pages: Record<string, ChapterPageState>;
  reflections: ReflectionEntry[];
  sessions: PracticeSession[];
  xp: number;
  lastChapterNumber?: number;
}

export type ViewRoute =
  | 'home'
  | 'workbooks'
  | 'workbook-1'
  | 'reader'
  | 'practices'
  | 'progress'
  | 'reflections'
  | 'how-to'
  | 'account'
  | 'faq'
  | 'contacts';

export type ChapterFilter = 'all' | 'ready' | 'development';
