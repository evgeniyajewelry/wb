import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser);
    setLoading(false);
  }), []);

  return {
    user,
    loading,
    signInGoogle: () => signInWithPopup(auth, googleProvider),
    signInEmail: (email: string, password: string) => signInWithEmailAndPassword(auth, email, password),
    signUpEmail: (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password),
    signOutUser: () => signOut(auth),
  };
}
