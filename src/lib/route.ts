import type { ViewRoute } from '../types/workbook';

const VIEWS: ViewRoute[] = ['home', 'workbooks', 'workbook-1', 'reader', 'practices', 'progress', 'reflections', 'how-to', 'account', 'faq', 'contacts'];

/** Поточна сторінка зберігається в адресі: #/practices, #/reader/5. */
export function readRoute(): { view: ViewRoute; chapter: number | null } {
  const [name, param] = window.location.hash.replace(/^#\/?/, '').split('/');
  const view = VIEWS.find((item) => item === name) ?? 'home';
  if (view !== 'reader') return { view, chapter: null };
  return /^\d+$/.test(param ?? '') ? { view, chapter: Number(param) } : { view: 'workbook-1', chapter: null };
}

export function writeRoute(view: ViewRoute, chapter?: number) {
  const hash = view === 'home' ? '' : `#/${view}${view === 'reader' && chapter ? `/${chapter}` : ''}`;
  if (window.location.hash === hash) return;
  window.history.pushState(null, '', window.location.pathname + window.location.search + hash);
}
