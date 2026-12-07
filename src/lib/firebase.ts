import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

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
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
