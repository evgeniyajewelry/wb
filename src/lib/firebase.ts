import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GithubAuthProvider, GoogleAuthProvider } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyA89ZlzkKfG4rGFZ_0JzTO3Ml_9fyD_BU4',
  authDomain: 'workbooks-68cf7.firebaseapp.com',
  databaseURL: 'https://workbooks-68cf7-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'workbooks-68cf7',
  storageBucket: 'workbooks-68cf7.firebasestorage.app',
  messagingSenderId: '684219396478',
  appId: '1:684219396478:web:696e70ca720189e21d832f',
  measurementId: 'G-WEKW8RLT8J',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);

// Локальне тестування з Firebase Emulator Suite: VITE_USE_FIREBASE_EMULATORS=true npm run dev
// У production ця змінна не задана, тож сайт працює з реальним Firebase.
if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(database, '127.0.0.1', 9000);
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const githubProvider = new GithubAuthProvider();
githubProvider.addScope('read:user');
githubProvider.addScope('user:email');
githubProvider.setCustomParameters({ allow_signup: 'true' });
