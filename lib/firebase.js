import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: 'AIzaSyBmBQhTG198gnABojsJ37mT4-mnKjYRmBY',
  authDomain: 'hscraftwebsite-ecfa5.firebaseapp.com',
  projectId: 'hscraftwebsite-ecfa5',
  storageBucket: 'hscraftwebsite-ecfa5.firebasestorage.app',
  messagingSenderId: '243764166900',
  appId: '1:243764166900:web:9ad4eb873a1b698dd09ea1',
  measurementId: 'G-TLFJJT9KXZ',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);

export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}
