import {createRoot} from 'react-dom/client';
import './index.css';
import { loadPublishedContent } from './lib/content';

const root = createRoot(document.getElementById('root')!);
if (window.location.pathname.replace(/\/$/, '') === '/admin') {
  void import('./admin/AdminApp').then(({ default: AdminApp }) => root.render(<AdminApp />));
} else {
  root.render(<main className="min-h-screen bg-canvas text-ink flex items-center justify-center"><p className="text-sm text-ink-muted">Завантажуємо…</p></main>);
  void Promise.all([import('./App.tsx'), loadPublishedContent()]).then(([{ default: App }]) => root.render(<App />));
}
