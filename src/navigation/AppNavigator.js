import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { auth } from '../firebase/config';
import DashboardScreen from '../screens/DashboardScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';

// Test if DashboardScreen can be imported
console.log('AppNavigator: Testing imports...');
console.log('AppNavigator: DashboardScreen imported:', DashboardScreen);
console.log('AppNavigator: LoginScreen imported:', LoginScreen);
console.log('AppNavigator: SignupScreen imported:', SignupScreen);

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigationRef = useRef(null);
  const [initialRoute, setInitialRoute] = useState('Login');

  // Check authentication state and navigate accordingly
  useEffect(() => {
    console.log('AppNavigator: Setting up auth state listener');
    
    // Test if auth is available
    if (!auth) {
      console.error('AppNavigator: Auth is not available!');
      setLoading(false);
      return;
    }
    
    console.log('AppNavigator: Auth is available, setting up listener');
    
    const unsubscribe = auth.onAuthStateChanged(user => {
      console.log('AppNavigator: Auth state changed:', user ? 'User logged in' : 'User logged out');
      console.log('AppNavigator: User object:', user);
      setUser(user);
      
      // Update initial route based on auth state
      if (user) {
        console.log('AppNavigator: Setting initial route to Dashboard');
        setInitialRoute('Dashboard');
      } else {
        console.log('AppNavigator: Setting initial route to Login');
        setInitialRoute('Login');
      }
      
      setLoading(false);
      
      // If user logs out, force a refresh by resetting the navigation
      if (!user) {
        console.log('AppNavigator: User logged out, resetting navigation');
        // Clear any cached navigation state
        navigationRef.current?.resetRoot({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      } else {
        console.log('AppNavigator: User logged in, should navigate to Dashboard');
      }
    });

    return unsubscribe;
  }, []);

  console.log('AppNavigator: Rendering, user:', user, 'loading:', loading, 'initialRoute:', initialRoute);

  if (loading) {
    console.log('AppNavigator: Showing loading state');
    // You can add a loading screen here if needed
    return null;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
