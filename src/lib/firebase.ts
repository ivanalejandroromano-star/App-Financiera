import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Initialize Firestore with experimental Force Long Polling and memory cache
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  localCache: memoryLocalCache()
}, firebaseConfig.firestoreDatabaseId);

export const auth = getAuth(app);

// Connectivity check
async function testConnection() {
  // Use a tiny delay to allow auth state to potentially initialize
  setTimeout(async () => {
    try {
      // If we're not signed in, trying to read a protected doc will throw a permission error,
      // not an "offline" error. We only want to alert if it's truly a network/config issue.
      if (auth.currentUser) {
        await getDocFromServer(doc(db, 'users', auth.currentUser.uid, 'settings', 'config'));
      }
    } catch (error) {
      if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('Could not reach Cloud Firestore backend'))) {
        console.error("Please check your Firebase configuration: Connection failed.");
      }
    }
  }, 1000);
}
testConnection();
