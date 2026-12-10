import { useState } from 'react';
import { BookOpenCheck, CalendarDays, CheckCircle2, Clock, Link2, LogOut, Mail, PenLine, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import type { OAuthProviderId } from '../hooks/useAuth';
import type { UserProfile } from '../hooks/useUserProfile';

interface AccountViewProps {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  linkedProviders: string[];
  profile: UserProfile | null;
  justCreated: boolean;
  profileError: string | null;
  stats: { donePages: number; completedChapters: number; totalChapters: number; reflections: number; sessions: number; xp: number };
  onLinkProvider: (providerId: OAuthProviderId) => Promise<unknown>;
  onContinue: () => void;
  onSignOut: () => void;
}

const PROVIDER_LABELS: Record<string, string> = {
  'google.com': 'Google',
  'github.com': 'GitHub',
  password: 'Email і пароль',
};

function formatDate(value: number | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

function linkErrorText(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/credential-already-in-use') return 'Цей акаунт уже використовується іншим користувачем Sensum.';
  if (code === 'auth/provider-already-linked') return 'Цей спосіб входу вже прив’язано.';
  if (code === 'auth/popup-closed-by-user') return 'Вікно було закрито до завершення прив’язки.';
  if (code === 'auth/operation-not-allowed') return 'Цей спосіб входу ще не ввімкнено у Firebase.';
  return 'Не вдалося прив’язати спосіб входу. Спробуйте ще раз.';
}

export function AccountView({
  uid, email, displayName, photoURL, linkedProviders, profile, justCreated, profileError, stats,
  onLinkProvider, onContinue, onSignOut,
}: AccountViewProps) {
  const [linking, setLinking] = useState<OAuthProviderId | null>(null);
  const [linkError, setLinkError] = useState('');
  const name = displayName ?? profile?.displayName ?? email?.split('@')[0] ?? 'Користувач';
  const avatar = photoURL ?? profile?.photoURL ?? null;
  const unlinked = (['google.com', 'github.com'] as OAuthProviderId[]).filter((id) => !linkedProviders.includes(id));

  const link = async (providerId: OAuthProviderId) => {
    setLinking(providerId);
    setLinkError('');
    try { await onLinkProvider(providerId); }
    catch (error) { setLinkError(linkErrorText(error)); }
    finally { setLinking(null); }
  };

  const statCards = [
    { icon: BookOpenCheck, label: 'Розділів завершено', value: `${stats.completedChapters} / ${stats.totalChapters}` },
    { icon: CheckCircle2, label: 'Сторінок пройдено', value: String(stats.donePages) },
    { icon: PenLine, label: 'Рефлексій', value: String(stats.reflections) },
    { icon: Clock, label: 'Практичних сесій', value: String(stats.sessions) },
  ];

  return (
    <section className="max-w-3xl mx-auto space-y-5" data-testid="account-page">
      {justCreated && (
        <div role="status" className="rounded-2xl border border-sage/30 bg-sage-tint p-5 flex items-start gap-3 text-sage-ink">
          <Sparkles className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Ваш особистий кабінет створено</p>
            <p className="text-sm mt-1 opacity-90">Тепер прогрес, чернетки й рефлексії зберігатимуться у вашому акаунті та будуть доступні з будь-якого пристрою.</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-paper p-7 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage mb-5">Особистий кабінет</p>
        <div className="flex items-center gap-4 mb-7">
          {avatar
            ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="w-16 h-16 rounded-2xl object-cover border border-line" />
            : <div className="w-16 h-16 rounded-2xl bg-sage-tint text-sage-ink flex items-center justify-center"><UserRound className="w-7 h-7" /></div>}
          <div className="min-w-0">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink break-words" data-testid="account-name">{name}</h1>
            {email && <p className="text-sm text-ink-muted break-all flex items-center gap-1.5 mt-1"><Mail className="w-4 h-4 shrink-0" />{email}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
          {statCards.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-line bg-canvas p-4">
              <Icon className="w-4 h-4 text-sage mb-2" />
              <p className="text-xl font-semibold text-ink">{value}</p>
              <p className="text-xs text-ink-muted mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 text-sm mb-7">
          <div>
            <dt className="text-xs text-ink-muted mb-1 flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />Учасник із</dt>
            <dd className="font-medium text-ink" data-testid="account-created">{formatDate(profile?.createdAt ?? null)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted mb-1">Досвід</dt>
            <dd className="font-medium text-ink">{stats.xp} XP</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-ink-muted mb-2 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" />Способи входу</dt>
            <dd className="flex flex-wrap gap-2" data-testid="account-providers">
              {linkedProviders.map((id) => (
                <span key={id} className="inline-flex items-center rounded-full bg-sage-tint text-sage-ink px-3 py-1 text-xs font-medium">{PROVIDER_LABELS[id] ?? id}</span>
              ))}
            </dd>
          </div>
        </dl>

        {unlinked.length > 0 && (
          <div className="rounded-xl border border-line bg-canvas p-5 mb-7">
            <p className="text-sm font-medium text-ink mb-1 flex items-center gap-2"><Link2 className="w-4 h-4 text-sage" />Додати спосіб входу</p>
            <p className="text-xs text-ink-muted mb-4">Прив’яжіть ще один акаунт, щоб входити в той самий кабінет різними способами.</p>
            <div className="flex flex-wrap gap-2">
              {unlinked.map((id) => (
                <button key={id} type="button" disabled={linking !== null} onClick={() => void link(id)} className="min-h-10 rounded-lg border border-line bg-paper px-4 text-sm font-medium hover:bg-parchment disabled:opacity-60 transition-colors">
                  {linking === id ? 'Зачекайте…' : `Прив’язати ${PROVIDER_LABELS[id]}`}
                </button>
              ))}
            </div>
            {linkError && <p role="alert" className="text-sm text-danger mt-3">{linkError}</p>}
          </div>
        )}

        {profileError && <p role="alert" className="text-sm text-danger mb-5">{profileError}</p>}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onContinue} className="inline-flex items-center justify-center min-h-11 rounded-lg bg-sage text-white hover:bg-sage-hover px-5 text-sm font-medium transition-colors">
            Продовжити навчання
          </button>
          <button type="button" onClick={onSignOut} className="inline-flex items-center justify-center gap-2 min-h-11 rounded-lg border border-line px-5 text-sm font-medium text-ink hover:bg-parchment transition-colors">
            <LogOut className="w-4 h-4" /> Вийти з акаунта
          </button>
        </div>
        <p className="text-[11px] text-ink-muted mt-6 break-all">ID акаунта: {uid}</p>
      </div>
    </section>
  );
}
