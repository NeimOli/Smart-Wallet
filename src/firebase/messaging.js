import { initializeApp } from 'firebase/app';
import { addDoc, collection, getFirestore, serverTimestamp } from 'firebase/firestore';
import { getToken as getFCMToken, getMessaging, isSupported } from 'firebase/messaging';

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

// VAPID key for web push notifications (you need to generate this in Firebase Console)
// Go to: https://console.firebase.google.com/project/smartwallet-c258f/settings/cloudmessaging
// Click "Generate key pair" under Web Push certificates
// Replace this with your actual VAPID key
const VAPID_KEY = "BAdRjI5dM1Fs2B4R3PiyupqlcYiY831p1GXjnF38eVF-VLPW9_k-7entHRnvSnnjmUbMR-xtjLn1UlkeC4qaYd8"; // Your actual VAPID key

// Initialize Firebase Messaging
let messaging = null;

// Initialize messaging if supported
const initializeMessaging = async () => {
  try {
    const supported = await isSupported();
    if (supported) {
      messaging = getMessaging(app);
      console.log('Firebase Messaging initialized successfully');
      return true;
    } else {
      console.log('Firebase Messaging not supported in this environment');
      return false;
    }
  } catch (error) {
    console.error('Error initializing Firebase Messaging:', error);
    return false;
  }
};

// Initialize on module load
initializeMessaging();

// Request notification permission and get real FCM token
export const requestNotificationPermission = async () => {
  try {
    // Check if messaging is supported
    if (!messaging) {
      console.log('Firebase Messaging not available, falling back to browser notifications');
      return await fallbackNotificationPermission();
    }
    
    // Request browser notification permission first
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      // Get real FCM token
      const token = await getFCMToken(messaging, { vapidKey: VAPID_KEY });
      
      if (token) {
        // Save token to Firestore
        await saveTokenToFirestore(token);
        console.log('Real FCM token obtained:', token);
        return token;
      } else {
        console.log('Failed to get FCM token');
        return null;
      }
    } else {
      console.log('Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('Error getting notification permission:', error);
    // Fallback to mock implementation
    return await fallbackNotificationPermission();
  }
};

// Fallback notification permission for unsupported environments
const fallbackNotificationPermission = async () => {
  try {
    // Request browser notification permission
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      // Generate mock FCM token
      const mockToken = 'web-' + Math.random().toString(36).substr(2, 9) + '-' + Math.random().toString(36).substr(2, 9);
      
      // Save mock token to Firestore
      await saveTokenToFirestore(mockToken);
      console.log('Fallback notification token:', mockToken);
      return mockToken;
    } else {
      console.log('Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('Error in fallback notification permission:', error);
    return null;
  }
};

// Save token to Firestore
const saveTokenToFirestore = async (token) => {
  try {
    const db = getFirestore(app);
    const tokensCollection = collection(db, 'fcmTokens');
    
    // Check if token already exists
    const { getDocs } = await import('firebase/firestore');
    const querySnapshot = await getDocs(tokensCollection);
    const existingToken = querySnapshot.docs.find(doc => doc.data().token === token);
    
    if (!existingToken) {
      // Add new token
      await addDoc(tokensCollection, {
        token,
        createdAt: serverTimestamp(),
        userAgent: navigator.userAgent,
        platform: 'web'
      });
      console.log('Web notification token saved to Firestore');
    } else {
      console.log('Web notification token already exists in Firestore');
    }
  } catch (error) {
    console.error('Error saving token to Firestore:', error);
  }
};

// Send notification (web version with FCM support)
export const sendNotification = async (title, body, data = {}) => {
  try {
    // Try to use real FCM first (requires Cloud Functions)
    if (messaging && data.fcmToken) {
      // This would typically be handled by Cloud Functions
      // For now, we'll show browser notification
      console.log('FCM notification would be sent to:', data.fcmToken);
    }
    
    // Use browser notifications for web
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(title, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💰</text></svg>',
        badge: '1',
        tag: 'smart-wallet',
        requireInteraction: false,
        data,
        silent: false
      });
      
      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);
      
      return true;
    } else {
      console.log('Notifications not supported or not granted');
      return false;
    }
  } catch (error) {
    console.error('Error sending notification:', error);
    return false;
  }
};

// Listen for messages (FCM version)
export const onMessage = (callback) => {
  if (messaging) {
    // Real FCM message listener
    return onFCMMessage(messaging, callback);
  } else {
    // Fallback for unsupported environments
    if (typeof window !== 'undefined') {
      window.addEventListener('message', (event) => {
        callback(event.data);
      });
    }
  }
};

// Listen for background messages (FCM version)
export const onBackgroundMessage = (callback) => {
  // This would require a service worker in production
  // For now, we'll log that it's not implemented
  console.log('Background messages require service worker implementation');
};

// Test function to verify FCM setup
export const testFCMSetup = async () => {
  try {
    console.log('=== Testing FCM Setup ===');
    
    // Check if messaging is supported
    const supported = await isSupported();
    console.log('FCM Supported:', supported);
    
    if (!messaging) {
      console.log('❌ Firebase Messaging not initialized');
      return false;
    }
    
    // Check VAPID key
    if (VAPID_KEY === "GENERATE_VAPID_KEY_HERE_AND_REPLACE_THIS") {
      console.log('❌ VAPID key not configured');
      console.log('Please generate VAPID key in Firebase Console and update the code');
      return false;
    }
    
    // Try to get token
    const permission = await Notification.requestPermission();
    console.log('Notification Permission:', permission);
    
    if (permission === 'granted') {
      const token = await getFCMToken(messaging, { vapidKey: VAPID_KEY });
      if (token) {
        console.log('✅ Real FCM Token obtained:', token);
        console.log('✅ FCM setup is working!');
        return true;
      } else {
        console.log('❌ Failed to get FCM token');
        return false;
      }
    } else {
      console.log('❌ Notification permission denied');
      return false;
    }
  } catch (error) {
    console.error('❌ FCM test failed:', error);
    return false;
  }
};

export { app, messaging };

