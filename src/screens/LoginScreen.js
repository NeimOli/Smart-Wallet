import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { signInWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, db } from '../firebase/config';
import { clearOnboarding } from '../utils/debugUtils';

const { width } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState(null);

  const handleLogin = async () => {
    console.log('LoginScreen: Login attempt with email:', email);
    
    // Basic validation
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Email validation - Fixed to accept standard email formats
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    console.log('LoginScreen: Email validation result:', emailRegex.test(email), 'for email:', email);
    
    if (!emailRegex.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    // Password validation
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // Check if email exists in users collection
      console.log('LoginScreen: Checking if email exists in Firestore...');
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', email)
      );
      const userSnapshot = await getDocs(usersQuery);
      console.log('LoginScreen: Firestore query result - documents found:', userSnapshot.docs.length);
      
      if (userSnapshot.empty) {
        console.log('LoginScreen: No user found in Firestore for email:', email);
        Alert.alert('Error', 'No account found with this email. Please sign up first.');
        // Refresh form state
        setEmail('');
        setPassword('');
        setShowPassword(false);
        return;
      }

      // Email exists, proceed with Firebase Auth
      console.log('LoginScreen: User found in Firestore, attempting Firebase sign in with email:', email);
      await signInWithEmailAndPassword(auth, email, password);
      console.log('LoginScreen: Firebase sign in successful');
      console.log('LoginScreen: Current user after sign in:', auth.currentUser);
      
      // After successful login, check if user wants to enable biometric login
      await checkAndOfferBiometricSetup();
      
      Alert.alert('Success', 'Welcome back!');
      
      // Navigation will be handled by Auth state listener
      console.log('LoginScreen: Navigation will be handled by Auth state listener');
    } catch (error) {
      console.error('LoginScreen: Login error details:', error);
      console.error('LoginScreen: Error code:', error.code);
      console.error('LoginScreen: Error message:', error.message);
      
      // Handle specific Firebase Auth errors
      if (error.code === 'auth/user-not-found') {
        Alert.alert('Error', 'No account found with this email. Please sign up first.');
      } else if (error.code === 'auth/wrong-password') {
        Alert.alert('Error', 'Incorrect password. Please try again.');
      } else if (error.code === 'auth/invalid-credential') {
        Alert.alert('Error', 'Email or password is incorrect. Please try again.');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Error', 'Invalid email address.');
      } else if (error.code === 'auth/user-disabled') {
        Alert.alert('Error', 'This account has been disabled. Please contact support.');
      } else if (error.code === 'auth/too-many-requests') {
        Alert.alert('Error', 'Too many failed attempts. Please try again later.');
      } else {
        Alert.alert('Error', 'Email or password is incorrect. Please try again.');
      }
      
      // Refresh form state on any authentication error
      setEmail('');
      setPassword('');
      setShowPassword(false);
    } finally {
      setLoading(false);
    }
  };

  // Check biometric support on component mount
  useEffect(() => {
    checkBiometricSupport();
    loadSavedCredentials();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      console.log('LoginScreen: Biometric hardware compatible:', compatible);
      
      if (compatible) {
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        console.log('LoginScreen: Biometric enrolled:', enrolled);
        setBiometricSupported(true);
        setBiometricEnrolled(enrolled);
      } else {
        setBiometricSupported(false);
        setBiometricEnrolled(false);
      }
    } catch (error) {
      console.error('LoginScreen: Error checking biometric support:', error);
      setBiometricSupported(false);
      setBiometricEnrolled(false);
    }
  };

  const loadSavedCredentials = async () => {
    try {
      // Check if any user has enabled biometric login
      // For demo purposes, we'll check if there's any user with biometric enabled
      const usersQuery = query(
        collection(db, 'users'),
        where('biometricLoginEnabled', '==', true)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        // Found a user with biometric enabled
        const userData = userSnapshot.docs[0].data();
        setSavedCredentials({
          email: userData.email,
          // Note: In a real app, you'd have a more secure way to handle this
          // For demo, we're just checking if biometric is enabled for any user
        });
        console.log('LoginScreen: Found user with biometric enabled:', userData.email);
      } else {
        console.log('LoginScreen: No users with biometric login enabled found');
        setSavedCredentials(null);
      }
    } catch (error) {
      console.error('LoginScreen: Error loading saved credentials:', error);
      setSavedCredentials(null);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      console.log('LoginScreen: Attempting biometric login');
      
      if (!biometricSupported) {
        Alert.alert('Not Supported', 'Biometric authentication is not supported on this device');
        return;
      }

      if (!biometricEnrolled) {
        Alert.alert('Not Enrolled', 'No biometric credentials are enrolled on this device');
        return;
      }

      // Check if we have saved credentials (user has enabled biometrics)
      if (!savedCredentials) {
        Alert.alert('No Saved Account', 'Please login with email and password first to enable biometric login');
        return;
      }

      // Show loading state
      setLoading(true);

      // Perform biometric authentication
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Login to Smart Wallet with Biometrics',
        fallbackLabel: 'Use password',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      console.log('LoginScreen: Biometric auth result:', result);

      if (result.success) {
        console.log('LoginScreen: Biometric authentication successful');
        
        try {
          // Get user data from Firestore
          const usersQuery = query(
            collection(db, 'users'),
            where('email', '==', savedCredentials.email)
          );
          const userSnapshot = await getDocs(usersQuery);
          
          if (!userSnapshot.empty) {
            const userData = userSnapshot.docs[0].data();
            console.log('LoginScreen: Found user data for biometric login:', userData.email);
            
            // Since user has enabled biometrics from profile, we need to authenticate with Firebase
            // For demo purposes, we'll set a temporary password and authenticate
            
            // Set a temporary password for biometric login
            const tempPassword = 'biometricTempPass' + Date.now();
            
            try {
              // Update user password in Firebase
              const userDoc = userSnapshot.docs[0];
              await updatePassword(auth.currentUser, tempPassword);
              
              console.log('LoginScreen: Updated user password for biometric login');
              
              // Now authenticate with the temporary password
              await signInWithEmailAndPassword(auth, savedCredentials.email, tempPassword);
              
              console.log('LoginScreen: Firebase authentication completed for biometric login');
              Alert.alert(
                'Biometric Login Successful',
                'Welcome back to Smart Wallet!',
                [
                  {
                    text: 'Continue to Dashboard',
                    onPress: () => {
                      console.log('LoginScreen: User confirmed biometric login completion');
                      Alert.alert('Success', 'You are now logged in to your Dashboard!');
                      setLoading(false);
                    }
                  }
                ]
              );
            } catch (error) {
              console.error('LoginScreen: Error updating password for biometric login:', error);
              Alert.alert('Error', 'Failed to complete biometric login. Please try again.');
              setLoading(false);
            }
          } else {
            console.log('LoginScreen: User not found in Firestore for biometric login');
            Alert.alert('Error', 'User account not found. Please login with email and password.');
            setLoading(false);
          }
        } catch (error) {
          console.error('LoginScreen: Error during biometric login completion:', error);
          Alert.alert('Error', 'Failed to complete biometric login. Please try again.');
          setLoading(false);
        }
      } else {
        console.log('LoginScreen: Biometric authentication failed');
        setLoading(false);
        Alert.alert('Authentication Failed', 'Biometric authentication was cancelled or failed');
      }
    } catch (error) {
      console.error('LoginScreen: Biometric login error:', error);
      setLoading(false);
      Alert.alert('Error', 'An error occurred during biometric authentication');
    }
  };

  const enableBiometricLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please login with email and password first');
      return;
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable biometric login for Smart Wallet',
        fallbackLabel: 'Cancel',
        cancelLabel: 'Cancel',
      });

      if (result.success) {
        // Save biometric preference to Firestore
        const user = auth.currentUser;
        if (user) {
          const usersQuery = query(
            collection(db, 'users'),
            where('email', '==', user.email)
          );
          const userSnapshot = await getDocs(usersQuery);
          
          if (!userSnapshot.empty) {
            const userDoc = userSnapshot.docs[0];
            await setDoc(doc(db, 'users', userDoc.id), {
              ...userDoc.data(),
              biometricLoginEnabled: true,
              biometricEnabledAt: new Date()
            }, { merge: true });
            
            setSavedCredentials({ email: user.email });
            Alert.alert('Success', 'Biometric login has been enabled for your account');
          }
        }
      }
    } catch (error) {
      console.error('LoginScreen: Error enabling biometric login:', error);
      Alert.alert('Error', 'Failed to enable biometric login');
    }
  };

  const checkAndOfferBiometricSetup = async () => {
    try {
      // Check if biometric hardware is available
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        console.log('LoginScreen: Biometric hardware not supported');
      }

      // Check if biometrics are enrolled
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        console.log('LoginScreen: Biometrics not enrolled');
      }

      // Check if user has already enabled biometric login
      const user = auth.currentUser;
      let biometricEnabled = false;
      if (user) {
        const usersQuery = query(
          collection(db, 'users'),
          where('email', '==', user.email)
        );
        const userSnapshot = await getDocs(usersQuery);
        
        if (!userSnapshot.empty) {
          const userData = userSnapshot.docs[0].data();
          biometricEnabled = userData.biometricLoginEnabled || false;
        }
      }

      // Check and request location permission
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      console.log('LoginScreen: Location permission status:', locationStatus);

      // Check and request notification permission
      const { status: notificationStatus } = await Notifications.requestPermissionsAsync();
      console.log('LoginScreen: Notification permission status:', notificationStatus);

      // Show comprehensive setup dialog
      Alert.alert(
        'Enable Smart Features?',
        'Smart Wallet can use biometric login, location services, and notifications to provide the best experience:',
        '',
        [
          {
            text: 'Not Now',
            style: 'cancel'
          },
          {
            text: 'Setup Features',
            onPress: () => showFeatureSetupDialog(compatible, enrolled, biometricEnabled, locationStatus, notificationStatus)
          }
        ]
      );
    } catch (error) {
      console.error('LoginScreen: Error checking biometric setup:', error);
    }
  };

  const showFeatureSetupDialog = (biometricSupported, biometricEnrolled, biometricEnabled, locationStatus, notificationStatus) => {
    const features = [];
    
    // Biometric status
    if (biometricSupported && biometricEnrolled && !biometricEnabled) {
      features.push('🔐 Biometric Login - Quick fingerprint/face access');
    } else if (!biometricSupported) {
      features.push('❌ Biometric Login - Not supported on this device');
    } else if (!biometricEnrolled) {
      features.push('⚠️ Biometric Login - Set up in device settings');
    } else if (biometricEnabled) {
      features.push('✅ Biometric Login - Already enabled');
    }

    // Location status
    if (locationStatus !== 'granted') {
      features.push('📍 Location Services - Find nearby services');
    } else {
      features.push('✅ Location Services - Already enabled');
    }

    // Notification status
    if (notificationStatus !== 'granted') {
      features.push('🔔 Notifications - Transaction alerts and updates');
    } else {
      features.push('✅ Notifications - Already enabled');
    }

    Alert.alert(
      'Smart Features Setup',
      features.join('\n') + '\n\nChoose which features to enable:',
      [
        {
          text: 'Skip All',
          style: 'cancel'
        },
        {
          text: 'Enable All',
          onPress: () => enableAllFeatures(biometricSupported, biometricEnrolled, biometricEnabled, locationStatus, notificationStatus)
        },
        {
          text: 'Custom Setup',
          onPress: () => showCustomSetupDialog(biometricSupported, biometricEnrolled, biometricEnabled, locationStatus, notificationStatus)
        }
      ]
    );
  };

  const showCustomSetupDialog = (biometricSupported, biometricEnrolled, biometricEnabled, locationStatus, notificationStatus) => {
    Alert.alert(
      'Custom Setup',
      'Which features would you like to enable?',
      [
        {
          text: 'Biometric Only',
          onPress: () => enableBiometricOnly(biometricSupported, biometricEnrolled, biometricEnabled)
        },
        {
          text: 'Location Only',
          onPress: () => enableLocationOnly(locationStatus)
        },
        {
          text: 'Notifications Only',
          onPress: () => enableNotificationsOnly(notificationStatus)
        },
        {
          text: 'Location + Notifications',
          onPress: () => enableLocationAndNotifications(locationStatus, notificationStatus)
        }
      ]
    );
  };

  const enableAllFeatures = async (biometricSupported, biometricEnrolled, biometricEnabled, locationStatus, notificationStatus) => {
    const results = [];
    
    // Enable biometric if available
    if (biometricSupported && biometricEnrolled && !biometricEnabled) {
      try {
        await enableBiometricLoginAfterLogin();
        results.push('✅ Biometric login enabled');
      } catch (error) {
        results.push('❌ Biometric login failed');
      }
    } else if (biometricEnabled) {
      // Already enabled, set savedCredentials to show button
      const user = auth.currentUser;
      if (user) {
        setSavedCredentials({ email: user.email });
      }
      results.push('✅ Biometric login already enabled');
    }

    // Enable location if not granted
    if (locationStatus !== 'granted') {
      try {
        await Location.requestForegroundPermissionsAsync();
        results.push('✅ Location services enabled');
      } catch (error) {
        results.push('❌ Location services failed');
      }
    } else {
      results.push('✅ Location services already enabled');
    }

    // Enable notifications if not granted
    if (notificationStatus !== 'granted') {
      try {
        await Notifications.requestPermissionsAsync();
        results.push('✅ Notifications enabled');
      } catch (error) {
        results.push('❌ Notifications failed');
      }
    } else {
      results.push('✅ Notifications already enabled');
    }

    Alert.alert('Setup Complete', results.join('\n'));
  };

  const enableBiometricOnly = async (biometricSupported, biometricEnrolled, biometricEnabled) => {
    if (biometricSupported && biometricEnrolled && !biometricEnabled) {
      await enableBiometricLoginAfterLogin();
    } else if (biometricEnabled) {
      // Already enabled, set savedCredentials to show button
      const user = auth.currentUser;
      if (user) {
        setSavedCredentials({ email: user.email });
        Alert.alert('Already Enabled', 'Biometric login is already enabled for your account');
      }
    } else if (!biometricEnrolled) {
      Alert.alert('Setup Required', 'Please set up biometric authentication in your device settings first.');
    }
  };

  const enableLocationOnly = async (locationStatus) => {
    if (locationStatus !== 'granted') {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        Alert.alert('Success', 'Location services enabled');
      } else {
        Alert.alert('Settings Required', 'Please enable location in your device settings.');
      }
    }
  };

  const enableNotificationsOnly = async (notificationStatus) => {
    if (notificationStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') {
        Alert.alert('Success', 'Notifications enabled');
      } else {
        Alert.alert('Settings Required', 'Please enable notifications in your device settings.');
      }
    }
  };

  const enableLocationAndNotifications = async (locationStatus, notificationStatus) => {
    const results = [];
    
    if (locationStatus !== 'granted') {
      const { status } = await Location.requestForegroundPermissionsAsync();
      results.push(status === 'granted' ? '✅ Location enabled' : '❌ Location failed');
    } else {
      results.push('✅ Location already enabled');
    }

    if (notificationStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      results.push(status === 'granted' ? '✅ Notifications enabled' : '❌ Notifications failed');
    } else {
      results.push('✅ Notifications already enabled');
    }

    Alert.alert('Setup Complete', results.join('\n'));
  };

  const enableBiometricLoginAfterLogin = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable biometric login for Smart Wallet',
        fallbackLabel: 'Cancel',
        cancelLabel: 'Cancel',
      });

      if (result.success) {
        // Save biometric preference to Firestore
        const user = auth.currentUser;
        if (user) {
          const usersQuery = query(
            collection(db, 'users'),
            where('email', '==', user.email)
          );
          const userSnapshot = await getDocs(usersQuery);
          
          if (!userSnapshot.empty) {
            const userDoc = userSnapshot.docs[0];
            await setDoc(doc(db, 'users', userDoc.id), {
              ...userDoc.data(),
              biometricLoginEnabled: true,
              biometricEnabledAt: new Date()
            }, { merge: true });
            
            // Set savedCredentials to make biometric button appear immediately
            setSavedCredentials({ email: user.email });
            
            Alert.alert('Success', 'Biometric login has been enabled for your account');
          }
        }
      }
    } catch (error) {
      console.error('LoginScreen: Error enabling biometric login:', error);
      Alert.alert('Error', 'Failed to enable biometric login');
    }
  };

  const handleResetOnboarding = async () => {
    try {
      await clearOnboarding();
      console.log('LoginScreen: Onboarding reset successfully');
      Alert.alert('Success', 'Onboarding reset! You will see Get Started screen on next reload.');
    } catch (error) {
      console.error('LoginScreen: Error resetting onboarding:', error);
      Alert.alert('Error', 'Failed to reset onboarding');
    }
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.logoContainer}>
            <Ionicons name="wallet" size={80} color="#fff" />
            <Text style={styles.title}>Smart Wallet</Text>
            <Text style={styles.subtitle}>Track your expenses wisely</Text>
          </View>

          <View style={styles.authContainer}>
            <Text style={styles.authTitle}>Welcome Back</Text>
            <Text style={styles.authSubtitle}>Sign in to your account</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="mail" size={20} color="#fff" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed" size={20} color="#fff" />
              <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor="#999"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.loginButtonContainer}>
              <TouchableOpacity 
                style={styles.authButton} 
                onPress={handleLogin} 
                disabled={loading}
              >
                <Text style={styles.authButtonText}>
                  {loading ? 'Signing In...' : 'Sign In'}
                </Text>
              </TouchableOpacity>
              
              {/* Biometric Icon inside Sign In button */}
              {biometricSupported && biometricEnrolled && savedCredentials && (
                <TouchableOpacity 
                  style={styles.biometricIconButton} 
                  onPress={handleBiometricLogin}
                  disabled={loading}
                >
                  <Ionicons name="finger-print" size={20} color="#667eea" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.resetOnboardingButton} onPress={handleResetOnboarding}>
              <Ionicons name="refresh-outline" size={16} color="#fff" />
              <Text style={styles.resetOnboardingText}>Reset Onboarding</Text>
            </TouchableOpacity>

            <View style={styles.switchContainer}>
              <Text style={styles.switchText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.switchLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.8)',
  },
  authContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    padding: 30,
    backdropFilter: 'blur(10)',
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
    textAlign: 'center',
  },
  authSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 30,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 15,
    marginLeft: 10,
  },
  authButton: {
    backgroundColor: '#fff',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    flex: 1,
  },
  authButtonText: {
    color: '#667eea',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  biometricIconButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resetOnboardingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  resetOnboardingText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 8,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchText: {
    color: '#fff',
    fontSize: 14,
  },
  switchLink: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  // Biometric Styles
  biometricSection: {
    marginVertical: 20,
    alignItems: 'center',
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  biometricButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  enableBiometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(102, 126, 234, 0.2)',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: 'rgba(102, 126, 234, 0.4)',
  },
  enableBiometricButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
});

export default LoginScreen;
