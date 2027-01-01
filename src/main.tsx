import {createRoot} from 'react-dom/client';
import './index.css';
import { applyCachedContent, refreshContent } from './lib/content';

/** Скільки чекаємо на свіжий контент, перш ніж показати сайт. Пізніша відповідь оновить його на місці. */
const CONTENT_WAIT_MS = 2500;

const root = createRoot(document.getElementById('root')!);

async function startSite() {
  root.render(<main className="min-h-screen bg-canvas text-ink flex items-center justify-center"><p className="text-sm text-ink-muted">Завантажуємо…</p></main>);
  applyCachedContent();
  const fresh = refreshContent();
  const [{ default: App }] = await Promise.all([
    import('./App.tsx'),
    Promise.race([fresh, new Promise((resolve) => window.setTimeout(resolve, CONTENT_WAIT_MS))]),
  ]);
  let shown = false;
  void fresh.then((changed) => {
    // Не перемальовуємо сторінку, якщо людина вже щось пише: нова версія з'явиться при наступному відкритті.
    const typing = document.activeElement?.matches('input, textarea, select');
    if (changed && shown && !typing) root.render(<App key="fresh" />);
  });
  await Promise.resolve();
  root.render(<App key="initial" />);
  shown = true;
}

if (window.location.pathname.replace(/\/$/, '') === '/admin') {
  void import('./admin/AdminApp').then(({ default: AdminApp }) => root.render(<AdminApp />));
} else {
  void startSite();
}
