import React from 'react';
import { BookOpen, Clock, Compass, Home, Moon, PenLine, Sun } from 'lucide-react';
import type { ViewRoute } from '../types/workbook';

interface LayoutProps {
  currentView: ViewRoute;
  onNavigate: (view: ViewRoute) => void;
  onQuickRead: () => void;
  quickReadLabel: string;
  toastMessage: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: Exclude<ViewRoute, 'reader'>;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Огляд', mobileLabel: 'Огляд', icon: Home },
  { id: 'workbook', label: 'Воркбук', mobileLabel: 'Воркбук', icon: BookOpen },
  { id: 'practices', label: 'Практики', mobileLabel: 'Практики', icon: Compass },
  { id: 'progress', label: 'Прогрес', mobileLabel: 'Прогрес', icon: Clock },
  { id: 'reflections', label: 'Рефлексії', mobileLabel: 'Нотатки', icon: PenLine },
];

export function Layout({
  currentView,
  onNavigate,
  onQuickRead,
  quickReadLabel,
  toastMessage,
  theme,
  onToggleTheme,
  children,
}: LayoutProps) {
  const activeNavId = currentView === 'reader' ? 'workbook' : currentView;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Desktop & Tablet Header — 3-Zone Top Bar Contract */}
      <header className="border-b border-line bg-paper/95 backdrop-blur-sm md:sticky md:top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-serif text-2xl font-semibold tracking-tight text-ink hover:text-sage transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Мій воркбук
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav aria-label="Основна навігація" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-sage"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
              title={theme === 'light' ? 'Темна тема' : 'Світла тема'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.8} />
              ) : (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.8} />
              )}
            </button>
            <button
              type="button"
              onClick={onQuickRead}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sage hover:bg-sage-hover rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              {quickReadLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 md:px-8 pt-7 pb-24 md:py-10">
        {children}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-line bg-paper/60 hidden md:block">
        <div className="max-w-[1200px] mx-auto px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p>
            Мій воркбук · Простір навчання та відкриттів. Усі записи зберігаються локально на цьому пристрої.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('workbook')}
              className="hover:text-ink transition-colors whitespace-nowrap cursor-pointer"
            >
              Усі розділи
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reflections')}
              className="hover:text-ink transition-colors whitespace-nowrap cursor-pointer"
            >
              Мої рефлексії
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation — capped at 64px (< 15% mobile viewport height) */}
      <nav
        aria-label="Мобільна навігація"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t border-line px-1 py-1.5 grid grid-cols-5 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[46px] rounded-lg px-1 transition-colors cursor-pointer ${
                isActive ? 'bg-sage-tint text-sage-ink font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
              <span className="text-[11px] leading-tight whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Non-blocking Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-lg bg-ink text-white text-sm font-medium shadow-md max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
