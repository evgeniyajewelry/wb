import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { AuthScreen } from './AuthScreen';
import AdminShell from './AdminShell';
import { loadContent } from '../data/cms';
import type { Chapter } from '../types/workbook';

export default function AdminEntry() {
  const { user, loading, signInGoogle, signInGithub, signInEmail, signUpEmail } = useAuth();
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setChapters(null); setError('');
    if (user) {
      void loadContent('draft').then(data => { if (active) setChapters(data); })
        .catch(() => { if (active) setError('Не вдалося завантажити чернетку з Firebase.'); });
    }
    return () => { active = false; };
  }, [user, attempt]);
  if (loading) return <p className="p-6">Перевіряємо обліковий запис…</p>;
  if (!user) return <main className="p-6"><a href="/">← На сайт</a><AuthScreen onGoogle={signInGoogle} onGithub={signInGithub} onEmailSignIn={signInEmail} onEmailSignUp={signUpEmail} /></main>;
  if (error) return <main className="p-6"><p role="alert">{error}</p><button onClick={() => setAttempt(n => n + 1)}>Повторити</button> · <a href="/">На сайт</a></main>;
  if (!chapters) return <p className="p-6">Завантажуємо CMS…</p>;
  return <AdminShell initial={chapters} />;
}
