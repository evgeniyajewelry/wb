import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  OAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type AuthCredential,
  type AuthProvider,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { auth, githubProvider, googleProvider } from '../lib/firebase';

export type OAuthProviderId = 'google.com' | 'github.com';

/**
 * Помилка, яку показуємо, коли email уже зареєстрований іншим способом входу.
 * Облікові дані нового провайдера зберігаються й автоматично прив'язуються
 * після того, як користувач увійде вже наявним способом.
 */
export class AccountExistsError extends Error {
  code = 'app/account-exists-pending-link';
  constructor(public email: string | null, public pendingProvider: OAuthProviderId) {
    super('account-exists-with-different-credential');
  }
}

const PROVIDERS: Record<OAuthProviderId, AuthProvider> = {
  'google.com': googleProvider,
  'github.com': githubProvider,
};

function credentialFromError(providerId: OAuthProviderId, error: unknown): AuthCredential | null {
  const err = error as Parameters<typeof GithubAuthProvider.credentialFromError>[0];
  const specific = providerId === 'github.com'
    ? GithubAuthProvider.credentialFromError(err)
    : GoogleAuthProvider.credentialFromError(err);
  // Запасний варіант: універсальний OAuth-парсер розуміє і access token, і id token.
  return specific ?? OAuthProvider.credentialFromError(err);
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // providerData змінюється в тому ж об'єкті User — лічильник змушує React перемалювати кабінет.
  const [revision, setRevision] = useState(0);
  const pendingCredentialRef = useRef<{ credential: AuthCredential; providerId: OAuthProviderId } | null>(null);

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser);
    setLoading(false);
  }), []);

  /** Якщо перед цим був конфлікт акаунтів — прив'язуємо відкладений провайдер. */
  const linkPending = useCallback(async (result: UserCredential) => {
    const pending = pendingCredentialRef.current;
    pendingCredentialRef.current = null;
    if (!pending) return result;
    try {
      const linked = await linkWithCredential(result.user, pending.credential);
      setUser(linked.user);
      setRevision((value) => value + 1);
      return linked;
    } catch {
      // Вхід уже відбувся — неприв'язаний провайдер можна додати пізніше в кабінеті.
      return result;
    }
  }, []);

  const signInWithProvider = useCallback(async (providerId: OAuthProviderId) => {
    try {
      const result = await signInWithPopup(auth, PROVIDERS[providerId]);
      return await linkPending(result);
    } catch (error) {
      if ((error as { code?: string })?.code === 'auth/account-exists-with-different-credential') {
        const credential = credentialFromError(providerId, error);
        if (credential) pendingCredentialRef.current = { credential, providerId };
        const email = (error as { customData?: { email?: string } })?.customData?.email ?? null;
        throw new AccountExistsError(email, providerId);
      }
      throw error;
    }
  }, [linkPending]);

  const linkProvider = useCallback(async (providerId: OAuthProviderId) => {
    if (!auth.currentUser) throw new Error('not-signed-in');
    const result = await linkWithPopup(auth.currentUser, PROVIDERS[providerId]);
    setUser(result.user);
    setRevision((value) => value + 1);
    return result;
  }, []);

  return {
    user,
    loading,
    revision,
    signInGoogle: () => signInWithProvider('google.com'),
    signInGithub: () => signInWithProvider('github.com'),
    signInEmail: async (email: string, password: string) => linkPending(await signInWithEmailAndPassword(auth, email, password)),
    signUpEmail: (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password),
    linkProvider,
    signOutUser: () => { pendingCredentialRef.current = null; return signOut(auth); },
  };
}
