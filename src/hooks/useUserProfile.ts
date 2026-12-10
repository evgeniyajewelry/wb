import { useEffect, useState } from 'react';
import { get, onValue, ref, serverTimestamp, set, update } from 'firebase/database';
import type { User } from 'firebase/auth';
import { database } from '../lib/firebase';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  providers: string[];
  createdAt: number | null;
  lastLoginAt: number | null;
}

function providerIds(user: User): string[] {
  const ids = user.providerData.map((info) => info.providerId).filter(Boolean);
  return ids.length ? Array.from(new Set(ids)) : [user.providerId];
}

function normalizeProfile(uid: string, value: unknown): UserProfile | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const providers = raw.providers && typeof raw.providers === 'object'
    ? Object.keys(raw.providers as object).map((key) => key.replace(/_/g, '.'))
    : [];
  return {
    uid,
    displayName: typeof raw.displayName === 'string' ? raw.displayName : null,
    email: typeof raw.email === 'string' ? raw.email : null,
    photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : null,
    providers,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : null,
    lastLoginAt: typeof raw.lastLoginAt === 'number' ? raw.lastLoginAt : null,
  };
}

/** Ключі RTDB не можуть містити крапку, тому google.com → google_com. */
function providersMap(user: User): Record<string, true> {
  return Object.fromEntries(providerIds(user).map((id) => [id.replace(/\./g, '_'), true]));
}

/**
 * Створює запис особистого кабінету users/{uid}/profile під час першого входу
 * (будь-яким способом: Google, GitHub, email) і оновлює його під час наступних.
 */
export async function ensureUserProfile(user: User): Promise<{ created: boolean }> {
  const profileRef = ref(database, `users/${user.uid}/profile`);
  const snapshot = await get(profileRef);
  const base = {
    displayName: user.displayName ?? null,
    email: user.email ?? null,
    photoURL: user.photoURL ?? null,
    providers: providersMap(user),
    lastLoginAt: serverTimestamp(),
  };
  if (!snapshot.exists()) {
    await set(profileRef, { ...base, createdAt: serverTimestamp() });
    return { created: true };
  }
  await update(profileRef, base);
  return { created: false };
}

export function useUserProfile(user: User | null, revision = 0) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [justCreated, setJustCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(null);
    setError(null);
    if (!user) {
      setJustCreated(false);
      return;
    }
    let cancelled = false;
    ensureUserProfile(user)
      .then(({ created }) => { if (!cancelled && created) setJustCreated(true); })
      .catch(() => { if (!cancelled) setError('Не вдалося зберегти профіль у базі даних.'); });

    const unsubscribe = onValue(ref(database, `users/${user.uid}/profile`), (snapshot) => {
      if (!cancelled) setProfile(normalizeProfile(user.uid, snapshot.val()));
    }, () => { if (!cancelled) setError('Не вдалося завантажити профіль.'); });

    return () => { cancelled = true; unsubscribe(); };
  // revision: перезапис профілю після прив'язки нового способу входу
  }, [user, revision]);

  return { profile, justCreated, error };
}
