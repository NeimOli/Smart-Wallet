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
  
  // Check first-time device state and auth
  useEffect(() => {
    let isMounted = true;

    const determineInitialRoute = async () => {
      try {
        // 1. Check local device storage
        const [hasSeenOnboarding, cachedPhone] = await Promise.all([
          AsyncStorage.getItem('hasSeenOnboarding'),
          AsyncStorage.getItem('lastLoggedInPhone')
        ]);

        console.log('AppNavigator: hasSeenOnboarding:', hasSeenOnboarding, 'cachedPhone:', cachedPhone);

        // 2. If new device (hasSeenOnboarding is not true), ALWAYS start at GetStarted
        if (hasSeenOnboarding !== 'true') {
          console.log('AppNavigator: New device detected -> Starting at GetStarted');
          if (isMounted) {
            setIsFirstTime(true);
            setInitialRoute('GetStarted');
            setOnboardingChecked(true);
            setLoading(false);
          }
          return;
        }

        // 3. Returning device: check if user is already authenticated
        if (auth?.currentUser || cachedPhone) {
          console.log('AppNavigator: Returning logged-in user -> Dashboard');
          if (isMounted) {
            setIsFirstTime(false);
            setInitialRoute('Dashboard');
            setOnboardingChecked(true);
            setLoading(false);
          }
        } else {
          console.log('AppNavigator: Returning device without active session -> Login');
          if (isMounted) {
            setIsFirstTime(false);
            setInitialRoute('Login');
            setOnboardingChecked(true);
            setLoading(false);
          }
        }
      } catch (error) {
        console.error('AppNavigator: Error determining initial route:', error);
        if (isMounted) {
          setIsFirstTime(true);
          setInitialRoute('GetStarted');
          setOnboardingChecked(true);
          setLoading(false);
        }
      }
    };

    determineInitialRoute();

    return () => {
      isMounted = false;
    };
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

  // Check authentication state listener
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = auth.onAuthStateChanged(firebaseUser => {
      setUser(firebaseUser);

      // Only redirect if onboarding has already been checked
      if (!onboardingChecked) return;

      if (firebaseUser) {
        if (navigationRef.current) {
          navigationRef.current.resetRoot({
            index: 0,
            routes: [{ name: 'Dashboard' }],
          });
        }
      }
    });

    return unsubscribe;
  }, [onboardingChecked]);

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
