import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence } from 'firebase/auth';
import { enableNetwork, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAeAYLNuF7adkVq05vTNtG0aNZJ-oRute0",
  authDomain: "smartwallet-c258f.firebaseapp.com",
  projectId: "smartwallet-c258f",
  storageBucket: "smartwallet-c258f.firebasestorage.app",
  messagingSenderId: "214191856717",
  appId: "1:214191856717:web:33557c3eb69a67156b5004",
  measurementId: "G-TX4VYTZGT1"
};

// Initialize Firebase
let app;
let auth;
let db;

try {
  app = initializeApp(firebaseConfig);
  console.log('Firebase Config: Firebase app initialized');

  // Initialize Firebase services with platform-specific persistence
  if (Platform.OS === 'web') {
    // Web: Use default localStorage persistence
    auth = getAuth(app);
    console.log('Firebase Config: Auth initialized for web (localStorage)');
  } else {
    // Native: Use React Native AsyncStorage persistence
    auth = getAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
    console.log('Firebase Config: Auth initialized for native (AsyncStorage)');
  }

  db = getFirestore(app);
  console.log('Firebase Config: Firestore initialized');
} catch (error) {
  console.error('Firebase Config: Error initializing Firebase:', error);
  // Set defaults to prevent crashes
  app = null;
  auth = null;
  db = null;
}

// Enable Firebase to always stay online (only if db was successfully initialized)
if (db) {
  enableNetwork(db)
    .then(() => {
      console.log('Firebase Config: Firebase Firestore is online');
    })
    .catch((error) => {
      console.error('Firebase Config: Error enabling Firebase network:', error);
    });
}

export { app, auth, db, enableNetwork };

