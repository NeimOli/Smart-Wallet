import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { auth } from '../firebase/config';
import AllTransactionsScreen from '../screens/AllTransactionsScreen';
import DashboardScreen from '../screens/DashboardScreen';
import GetStartedScreen from '../screens/GetStartedScreen';
import LocationPermissionScreen from '../screens/LocationPermissionScreen';
import LoginScreen from '../screens/LoginScreen';
import NotificationPermissionScreen from '../screens/NotificationPermissionScreen';
import SignupScreen from '../screens/SignupScreen';
import TransactionDetailsScreen from '../screens/TransactionDetailsScreen';
import { checkOnboardingState, clearOnboarding, initDebugUtils } from '../utils/debugUtils';
import { useTheme } from '../contexts/ThemeContext';
import { DefaultTheme, DarkTheme } from '@react-navigation/native';

// Test if DashboardScreen can be imported
console.log('AppNavigator: Testing imports...');
console.log('AppNavigator: DashboardScreen imported:', DashboardScreen);
console.log('AppNavigator: LoginScreen imported:', LoginScreen);
console.log('AppNavigator: SignupScreen imported:', SignupScreen);

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isDarkMode, colors } = useTheme();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFirstTime, setIsFirstTime] = useState(true);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const navigationRef = useRef(null);
  const [initialRoute, setInitialRoute] = useState('GetStarted'); // Default to GetStarted

  console.log('AppNavigator: Initial state - isFirstTime:', isFirstTime, 'initialRoute:', initialRoute);
  
  // Check if it's first time opening the app
  useEffect(() => {
    const checkFirstTime = async () => {
      try {
        const hasSeenOnboarding = await AsyncStorage.getItem('hasSeenOnboarding');
        console.log('Checking onboarding status:', hasSeenOnboarding);
        if (hasSeenOnboarding === 'true') {
          console.log('User has seen onboarding, going to Login');
          setIsFirstTime(false);
          setInitialRoute('Login');
        } else {
          console.log('First time user, showing Get Started');
          setIsFirstTime(true);
          setInitialRoute('GetStarted');
        }
        setOnboardingChecked(true);
      } catch (error) {
        console.error('Error checking first time status:', error);
        setIsFirstTime(true);
        setInitialRoute('GetStarted');
        setOnboardingChecked(true);
      }
    };
    checkFirstTime();
  }, []);

  // Debug functions for development
  useEffect(() => {
    // Initialize debug utilities
    initDebugUtils();
    
    // Add debug functions to window for easy access in browser console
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
          const forced = await clearOnboarding();
          if (forced) {
            // Force reload to see GetStarted screen
            window.location.reload();
          }
        },
        getState: async () => {
          const state = await checkOnboardingState();
          return state;
        }
      };
      
      console.log('Debug functions available in browser console:');
      console.log('window.debugSmartWallet.checkOnboardingState()');
      console.log('window.debugSmartWallet.clearOnboarding()');
      console.log('window.debugSmartWallet.forceFirstTime()');
      console.log('window.debugSmartWallet.getState()');
    }
  }, []);

  // Check authentication state and navigate accordingly
  useEffect(() => {
    console.log('AppNavigator: Setting up auth state listener');

    // Test if auth is available
    if (!auth) {
      console.error('AppNavigator: Auth is not available! Firebase may have failed to initialize.');
      console.error('AppNavigator: Please check Firebase configuration and internet connection.');
      setLoading(false);
      // Set default route to GetStarted if auth is not available
      setInitialRoute('GetStarted');
      return;
    }

    console.log('AppNavigator: Auth is available, setting up listener');

    const unsubscribe = auth.onAuthStateChanged(user => {
      console.log('AppNavigator: Auth state changed:', user ? 'User logged in' : 'User logged out');
      console.log('AppNavigator: User object:', user);
      console.log('AppNavigator: isFirstTime:', isFirstTime, 'onboardingChecked:', onboardingChecked);
      setUser(user);

      // Update initial route based on auth state and onboarding status
      if (user) {
        console.log('AppNavigator: User logged in, navigating to Dashboard');
        setInitialRoute('Dashboard');

        // Navigate immediately if user is logged in
        if (navigationRef.current) {
          navigationRef.current.resetRoot({
            index: 0,
            routes: [{ name: 'Dashboard' }],
          });
        }
      } else {
        console.log('AppNavigator: User logged out, checking onboarding status...');

        // For logged out users, check if they've seen onboarding
        if (onboardingChecked) {
          console.log('AppNavigator: Returning user has seen onboarding, going to Login');
          setInitialRoute('Login');

          // Navigate to Login if user is logged out
          if (navigationRef.current) {
            navigationRef.current.resetRoot({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }
        } else {
          console.log('AppNavigator: First-time user or onboarding not checked, defaulting to GetStarted');
          setInitialRoute('GetStarted');

          // Navigate to GetStarted if first time user
          if (navigationRef.current) {
            navigationRef.current.resetRoot({
              index: 0,
              routes: [{ name: 'GetStarted' }],
            });
          }
        }
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [isFirstTime, onboardingChecked]);

  console.log('AppNavigator: Rendering, user:', user, 'loading:', loading, 'initialRoute:', initialRoute, 'isFirstTime:', isFirstTime, 'onboardingChecked:', onboardingChecked);

  if (loading) {
    console.log('AppNavigator: Showing loading state');
    // You can add a loading screen here if needed
    return null;
  }

  const navTheme = isDarkMode ? {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  } : {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
        }}
      >
        <Stack.Screen name="GetStarted" component={GetStartedScreen} />
        <Stack.Screen name="NotificationPermission" component={NotificationPermissionScreen} />
        <Stack.Screen name="LocationPermission" component={LocationPermissionScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="AllTransactions" component={AllTransactionsScreen} />
        <Stack.Screen name="TransactionDetails" component={TransactionDetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
