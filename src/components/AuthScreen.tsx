import { useState, type FormEvent } from 'react';
import { BookOpen, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';

interface AuthScreenProps {
  onGoogle: () => Promise<unknown>;
  onEmailSignIn: (email: string, password: string) => Promise<unknown>;
  onEmailSignUp: (email: string, password: string) => Promise<unknown>;
}

function readableAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'Ця електронна адреса вже зареєстрована. Спробуйте увійти.',
    'auth/invalid-email': 'Перевірте правильність електронної адреси.',
    'auth/weak-password': 'Пароль має містити щонайменше 6 символів.',
    'auth/invalid-credential': 'Неправильна адреса або пароль.',
    'auth/user-disabled': 'Цей обліковий запис вимкнено.',
    'auth/popup-closed-by-user': 'Вікно входу Google було закрито.',
    'auth/popup-blocked': 'Браузер заблокував вікно входу. Дозвольте спливаючі вікна та повторіть спробу.',
    'auth/unauthorized-domain': 'Домен сайту ще не доданий до дозволених доменів Firebase Authentication.',
    'auth/network-request-failed': 'Немає з’єднання. Перевірте інтернет і спробуйте ще раз.',
  };
  return messages[code] ?? 'Не вдалося виконати вхід. Спробуйте ще раз.';
}

export function AuthScreen({ onGoogle, onEmailSignIn, onEmailSignUp }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(readableAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(() => mode === 'login' ? onEmailSignIn(email.trim(), password) : onEmailSignUp(email.trim(), password));
  };

  return (
    <main className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-line bg-paper p-7 sm:p-9 shadow-sm">
        <div className="flex justify-center mb-5">
          <div className="h-14 w-14 rounded-2xl bg-sage-tint text-sage-ink flex items-center justify-center">
            <BookOpen className="h-7 w-7" strokeWidth={1.6} />
          </div>
        </div>
        <p className="text-center text-xs uppercase tracking-[0.2em] text-ink-muted mb-2">Особистий простір</p>
        <h1 className="font-serif text-3xl font-semibold text-center mb-2">Мій воркбук</h1>
        <p className="text-sm text-ink-muted text-center mb-7">Увійдіть, щоб зберігати прогрес і продовжувати роботу з будь-якого пристрою.</p>

        <button type="button" disabled={busy} onClick={() => void run(onGoogle)} className="w-full min-h-12 rounded-lg border border-line bg-paper hover:bg-parchment disabled:opacity-60 font-medium flex items-center justify-center gap-3 transition-colors">
          <svg aria-hidden="true" viewBox="0 0 48 48" className="w-5 h-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.92c-.58 2.96-2.26 5.48-4.74 7.18l7.72 5.99c4.51-4.17 7.08-10.31 7.08-17.64Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.81l-7.72-5.99c-2.14 1.45-4.88 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
          Продовжити з Google
        </button>

        <div className="flex items-center gap-3 my-6"><span className="h-px flex-1 bg-line"/><span className="text-xs text-ink-muted">або через email</span><span className="h-px flex-1 bg-line"/></div>

        <div className="grid grid-cols-2 rounded-lg bg-parchment p-1 mb-5">
          <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`rounded-md py-2 text-sm font-medium transition-colors ${mode === 'login' ? 'bg-paper text-ink shadow-sm' : 'text-ink-muted'}`}>Вхід</button>
          <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`rounded-md py-2 text-sm font-medium transition-colors ${mode === 'register' ? 'bg-paper text-ink shadow-sm' : 'text-ink-muted'}`}>Реєстрація</button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block"><span className="block text-sm font-medium mb-1.5">Електронна пошта</span><span className="relative block"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"/><input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="w-full h-11 rounded-lg border border-line bg-canvas pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-sage/30"/></span></label>
          <label className="block"><span className="block text-sm font-medium mb-1.5">Пароль</span><span className="relative block"><LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"/><input type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Щонайменше 6 символів" className="w-full h-11 rounded-lg border border-line bg-canvas pl-10 pr-11 text-sm outline-none focus:ring-2 focus:ring-sage/30"/><button type="button" aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'} onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted">{showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}</button></span></label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="w-full min-h-12 rounded-lg bg-sage text-white hover:bg-sage-hover disabled:opacity-60 font-medium transition-colors">{busy ? 'Зачекайте…' : mode === 'login' ? 'Увійти' : 'Створити акаунт'}</button>
        </form>
        <p className="text-xs leading-relaxed text-ink-muted text-center mt-6">Ваш прогрес, рефлексії та практики зберігатимуться у вашому особистому обліковому записі.</p>
      </section>
    </main>
  );
}
