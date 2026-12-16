// EduHome Firebase web configuration (Firebase web keys are public client config).
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-storage.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDLp9T-73O7eCr0AUCzJymUP4DkZzRDN1I',
  authDomain: 'eduhome-e6e44.firebaseapp.com',
  projectId: 'eduhome-e6e44',
  storageBucket: 'eduhome-e6e44.firebasestorage.app',
  messagingSenderId: '166476249898',
  appId: '1:166476249898:web:91629e0eb0524a69893c53',
  measurementId: 'G-16F61ZMW5D'
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
