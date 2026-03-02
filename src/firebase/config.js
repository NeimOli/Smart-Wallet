import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence } from 'firebase/auth';
import { enableNetwork, getFirestore } from 'firebase/firestore';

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
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

const db = getFirestore(app);

console.log('Firebase Config: Firebase app initialized');
console.log('Firebase Config: Auth initialized');
console.log('Firebase Config: Firestore initialized');

// Enable Firebase to always stay online
enableNetwork(db)
  .then(() => {
    console.log('Firebase Config: Firebase Firestore is online');
  })
  .catch((error) => {
    console.error('Firebase Config: Error enabling Firebase network:', error);
  });

export { app, auth, db, enableNetwork };

