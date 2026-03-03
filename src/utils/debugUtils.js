import AsyncStorage from '@react-native-async-storage/async-storage';
import { testFCMSetup } from '../firebase/messaging';

// Debug utility to clear onboarding state
export const clearOnboarding = async () => {
  try {
    await AsyncStorage.removeItem('hasSeenOnboarding');
    await AsyncStorage.removeItem('notificationPermission');
    await AsyncStorage.removeItem('fcmToken');
    console.log('Onboarding state cleared! App will show GetStarted screen on next reload.');
    return true;
  } catch (error) {
    console.error('Error clearing onboarding state:', error);
    return false;
  }
};

// Check current onboarding state
export const checkOnboardingState = async () => {
  try {
    const hasSeenOnboarding = await AsyncStorage.getItem('hasSeenOnboarding');
    const notificationPermission = await AsyncStorage.getItem('notificationPermission');
    const fcmToken = await AsyncStorage.getItem('fcmToken');
    
    console.log('=== Current Onboarding State ===');
    console.log('hasSeenOnboarding:', hasSeenOnboarding);
    console.log('notificationPermission:', notificationPermission);
    console.log('fcmToken:', fcmToken);
    console.log('=== End State ===');
    
    return {
      hasSeenOnboarding,
      notificationPermission,
      fcmToken
    };
  } catch (error) {
    console.error('Error checking onboarding state:', error);
    return null;
  }
};

// Force first-time user state
export const forceFirstTime = async () => {
  try {
    await AsyncStorage.setItem('hasSeenOnboarding', 'false');
    console.log('Forced first-time user state! App will show GetStarted screen.');
    return true;
  } catch (error) {
    console.error('Error forcing first-time state:', error);
    return false;
  }
};

// Initialize debug utilities
export const initDebugUtils = () => {
  if (typeof window !== 'undefined') {
    window.debugSmartWallet = {
      checkOnboardingState,
      clearOnboarding: async () => {
        const cleared = await clearOnboarding();
        if (cleared) {
          // Force reload to see GetStarted screen
          window.location.reload();
        }
      },
      forceFirstTime: async () => {
        const forced = await forceFirstTime();
        if (forced) {
          // Force reload to see GetStarted screen
          window.location.reload();
        }
      },
      getState: async () => {
        const state = await checkOnboardingState();
        return state;
      },
      testFCM: async () => {
        const result = await testFCMSetup();
        return result;
      },
      deleteUser: async (email) => {
        console.log('⚠️ WARNING: This will permanently delete user data!');
        const result = await deleteUserByEmail(email);
        console.log('Delete result:', result);
        return result;
      },
      getAllUsers: async () => {
        const result = await getAllUsers();
        console.log('All users:', result);
        return result;
      }
    };
    
    console.log('Debug functions available in browser console:');
    console.log('window.debugSmartWallet.checkOnboardingState()');
    console.log('window.debugSmartWallet.clearOnboarding()');
    console.log('window.debugSmartWallet.forceFirstTime()');
    console.log('window.debugSmartWallet.getState()');
    console.log('window.debugSmartWallet.testFCM()');
    console.log('window.debugSmartWallet.getAllUsers()');
    console.log('window.debugSmartWallet.deleteUser("user@example.com")');
  }
};
