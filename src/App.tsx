import { useCallback, useEffect, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AuthScreen } from './components/AuthScreen';
import { HomeView } from './components/HomeView';
import { HelpView } from './components/HelpView';
import { Layout } from './components/Layout';
import { PracticesView } from './components/PracticesView';
import { ProgressView } from './components/ProgressView';
import { ReaderView } from './components/ReaderView';
import { ReflectionsView } from './components/ReflectionsView';
import { WorkbookView } from './components/WorkbookView';
import { WorkbooksView } from './components/WorkbooksView';
import { CHAPTERS } from './data/chapters';
import { useAuth } from './hooks/useAuth';
import { useUserProfile } from './hooks/useUserProfile';
import { useWorkbookState } from './hooks/useWorkbookState';
import type { ViewRoute } from './types/workbook';

export default function App() {
  const { user, loading: authLoading, revision, signInGoogle, signInGithub, signInEmail, signUpEmail, linkProvider, signOutUser } = useAuth();
  const { profile, justCreated, error: profileError } = useUserProfile(user, revision);
  const {
    state, loading: progressLoading, toastMessage, donePagesCount, readyChaptersCount,
    completedReadyChaptersCount, touchChapter, setChapterPage, toggleChapterDone,
    completeExercise, saveDraft, saveReflection, deleteReflection, logPracticeSession,
  } = useWorkbookState(user?.uid ?? null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('wb-theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const [currentView, setCurrentView] = useState<ViewRoute>('home');
  const [activeChapterNumber, setActiveChapterNumber] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('wb-theme', theme); } catch { /* theme remains active for this session */ }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light');
  }, []);

  const navigate = useCallback((view: ViewRoute) => {
    setCurrentView(view);
    if (view !== 'reader') setActiveChapterNumber(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openChapter = useCallback((chapterNumber: number) => {
    setActiveChapterNumber(chapterNumber);
    setCurrentView('reader');
    touchChapter(chapterNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [touchChapter]);

  const handleQuickRead = useCallback(() => {
    if (state.lastChapterNumber) openChapter(state.lastChapterNumber);
    else navigate('workbook-1');
  }, [state.lastChapterNumber, openChapter, navigate]);

  const quickReadLabel = state.lastChapterNumber ? `Розділ ${state.lastChapterNumber}` : 'До воркбуку';
  const hasCompletedExercise = Object.values(state.pages).some((page) => (page.completedExercises?.length ?? 0) > 0);
  const activeChapter = activeChapterNumber !== null
    ? CHAPTERS.find((c) => c.number === activeChapterNumber) ?? null : null;

  if (progressLoading) {
    return <main className="min-h-screen bg-canvas text-ink flex items-center justify-center"><p className="text-sm text-ink-muted">Завантажуємо ваш прогрес…</p></main>;
  }

  return (
    <Layout
      currentView={currentView}
      onNavigate={navigate}
      onQuickRead={handleQuickRead}
      quickReadLabel={quickReadLabel}
      toastMessage={toastMessage}
      theme={theme}
      onToggleTheme={toggleTheme}
      userEmail={user?.email ?? user?.displayName ?? null}
      onSignOut={user ? () => { void signOutUser(); navigate('home'); } : undefined}
    >
      {currentView === 'home' && <HomeView state={state} donePagesCount={donePagesCount} readyChaptersCount={readyChaptersCount} completedReadyChaptersCount={completedReadyChaptersCount} onNavigate={navigate} onOpenChapter={openChapter} />}
      {currentView === 'workbooks' && <WorkbooksView onOpenFirstWorkbook={() => navigate('workbook-1')} />}
      {currentView === 'workbook-1' && <WorkbookView state={state} onOpenChapter={openChapter} user={user ? { uid: user.uid, displayName: user.displayName } : null} hasCompletedExercise={hasCompletedExercise} onGoToAccount={() => navigate('account')} />}
      {currentView === 'reader' && activeChapter && <ReaderView chapter={activeChapter} state={state} onBackToWorkbook={() => navigate('workbook-1')} onOpenChapter={openChapter} onPageChange={setChapterPage} onToggleChapterDone={toggleChapterDone} onCompleteExercise={completeExercise} onSaveDraft={saveDraft} onSaveReflection={saveReflection} onLogSession={logPracticeSession} />}
      {currentView === 'reader' && !activeChapter && <WorkbookView state={state} onOpenChapter={openChapter} user={user ? { uid: user.uid, displayName: user.displayName } : null} hasCompletedExercise={hasCompletedExercise} onGoToAccount={() => navigate('account')} />}
      {currentView === 'practices' && <PracticesView state={state} onOpenChapter={openChapter} onLogSession={logPracticeSession} />}
      {currentView === 'progress' && <ProgressView state={state} donePagesCount={donePagesCount} readyChaptersCount={readyChaptersCount} completedReadyChaptersCount={completedReadyChaptersCount} onOpenChapter={openChapter} />}
      {currentView === 'reflections' && <ReflectionsView reflections={state.reflections} onDeleteReflection={deleteReflection} onOpenChapter={openChapter} onGoToWorkbook={() => navigate('workbook-1')} />}
      {currentView === 'how-to' && <HelpView category="how-to" />}
      {currentView === 'account' && (
        authLoading
          ? <section className="max-w-3xl mx-auto text-sm text-ink-muted">Перевіряємо обліковий запис…</section>
          : user
            ? (
              <AccountView
                uid={user.uid}
                email={user.email}
                displayName={user.displayName}
                photoURL={user.photoURL}
                linkedProviders={user.providerData.map((info) => info.providerId)}
                profile={profile}
                justCreated={justCreated}
                profileError={profileError}
                stats={{
                  donePages: donePagesCount,
                  completedChapters: completedReadyChaptersCount,
                  totalChapters: readyChaptersCount,
                  reflections: state.reflections.length,
                  sessions: state.sessions.length,
                  xp: state.xp,
                }}
                onLinkProvider={linkProvider}
                onContinue={handleQuickRead}
                onSignOut={() => { void signOutUser(); navigate('home'); }}
              />
            )
            : (
              <AuthScreen
                onGoogle={signInGoogle}
                onGithub={signInGithub}
                onEmailSignIn={signInEmail}
                onEmailSignUp={signUpEmail}
              />
            )
      )}
      {currentView === 'faq' && <HelpView category="faq" />}
      {currentView === 'contacts' && <HelpView category="contacts" />}
    </Layout>
  );
}
