import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { addDoc, collection, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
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
  // Phone/OTP states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [countryCode, setCountryCode] = useState('+977'); // Default Nepal
  const [showRecaptcha, setShowRecaptcha] = useState(false);
  
  // Common states
  const [loading, setLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState(null);
  const [biometricType, setBiometricType] = useState(null); // 'faceid', 'fingerprint', or null
  
  // Recaptcha verifier reference
  const recaptchaVerifierRef = useRef(null);

  // Phone/OTP Authentication Functions
  const handleSendOtp = async () => {
    const fullPhoneNumber = countryCode + phoneNumber;
    
    // Phone number validation
    const nepalPhoneRegex = /^[9][6-9]\d{8}$/;
    if (!nepalPhoneRegex.test(phoneNumber)) {
      Alert.alert('Error', 'Please enter a valid Nepal phone number (e.g., 98XXXXXXXX)');
      return;
    }

    setLoading(true);
    try {
      console.log('LoginScreen: Sending OTP to:', fullPhoneNumber);
      
      // Check if user exists with this phone number
      const usersQuery = query(
        collection(db, 'users'),
        where('phoneNumber', '==', fullPhoneNumber)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (userSnapshot.empty) {
        Alert.alert('Account Not Found', 'No account found with this phone number. Please sign up first.');
        setLoading(false);
        return;
      }
      
      // Generate and store OTP in Firestore
      const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const otpData = {
        phoneNumber: fullPhoneNumber,
        otp: generatedOtp,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes expiry
        attempts: 0,
        deleted: false
      };
      
      // Store OTP in Firestore (you'd need an 'otps' collection)
      await addDoc(collection(db, 'otps'), otpData);
      
      console.log('LoginScreen: Generated OTP:', generatedOtp);
      
      // In production, you would send this OTP via SMS using a service like Twilio
      // For now, we'll show it in an alert for testing
      Alert.alert(
        'OTP Generated (Testing Mode)',
        `Your OTP is: ${generatedOtp}\n\nIn production, this would be sent via SMS to ${fullPhoneNumber}`,
        [
          { text: 'OK', onPress: () => {
            setOtpSent(true);
            setShowOtpInput(true);
            setLoading(false);
          }}
        ]
      );
      
    } catch (error) {
      console.error('LoginScreen: Error sending OTP:', error);
      Alert.alert('Error', 'Failed to send OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      Alert.alert('Error', 'Please enter a valid 4-digit OTP');
      return;
    }

    setLoading(true);
    try {
      console.log('LoginScreen: Verifying OTP:', otp);
      
      const fullPhoneNumber = countryCode + phoneNumber;
      
      // Query OTP from Firestore
      const otpQuery = query(
        collection(db, 'otps'),
        where('phoneNumber', '==', fullPhoneNumber),
        where('otp', '==', otp),
        where('deleted', '==', false)
      );
      const otpSnapshot = await getDocs(otpQuery);
      
      if (otpSnapshot.empty) {
        Alert.alert('Invalid OTP', 'The OTP you entered is incorrect or has expired.');
        setLoading(false);
        return;
      }
      
      // Check if OTP has expired
      const otpDoc = otpSnapshot.docs[0];
      const otpData = otpDoc.data();
      const now = new Date();
      const expiresAt = new Date(otpData.expiresAt);
      
      if (now > expiresAt) {
        Alert.alert('OTP Expired', 'The OTP has expired. Please request a new one.');
        // Delete expired OTP using the document reference
        const otpRef = doc(db, 'otps', otpDoc.id);
        await setDoc(otpRef, { deleted: true }, { merge: true });
        setLoading(false);
        return;
      }
      
      // Check attempts
      if (otpData.attempts >= 3) {
        Alert.alert('Too Many Attempts', 'Too many incorrect attempts. Please request a new OTP.');
        const otpRef = doc(db, 'otps', otpDoc.id);
        await setDoc(otpRef, { deleted: true }, { merge: true });
        setLoading(false);
        return;
      }
      
      // Increment attempts
      await updateDoc(doc(db, 'otps', otpDoc.id), {
        attempts: otpData.attempts + 1
      });
      
      // OTP is valid, proceed with login
      const usersQuery = query(
        collection(db, 'users'),
        where('phoneNumber', '==', fullPhoneNumber)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (userSnapshot.empty) {
        Alert.alert('Account Not Found', 'No account found with this phone number. Please sign up first.');
        setLoading(false);
        return;
      }
      
      // User exists, proceed with login
      const userData = userSnapshot.docs[0].data();
      console.log('LoginScreen: User found with phone:', userData.email || userData.phoneNumber);

      // Save user session & biometric information locally for instant Face ID login
      try {
        await AsyncStorage.setItem('lastLoggedInPhone', fullPhoneNumber);
        await AsyncStorage.setItem('biometricUserPhone', fullPhoneNumber);
        await AsyncStorage.setItem('biometricUserData', JSON.stringify(userData));
        if (userData.biometricLoginEnabled) {
          await AsyncStorage.setItem('biometricEnabled', 'true');
        }
      } catch (e) {
        console.log('LoginScreen: AsyncStorage save error:', e);
      }
      
      // Mark used OTP as deleted
      const otpRef = doc(db, 'otps', otpDoc.id);
      await setDoc(otpRef, { deleted: true }, { merge: true });
      
      // Since Firebase Auth functions aren't available, we'll use OTP as the authentication method
      // Store user session info for the app to recognize the logged-in user
      console.log('LoginScreen: User authenticated via OTP');
      
      // Manually navigate to Dashboard since we're not using Firebase Auth
      Alert.alert(
        'Success', 
        'Login successful!',
        [
          {
            text: 'Continue',
            onPress: () => {
              navigation.replace('Dashboard', { 
                phoneNumber: fullPhoneNumber,
                userData: userData
              });
            }
          }
        ]
      );
      
      setOtp('');
      setShowOtpInput(false);
      setOtpSent(false);
      setLoading(false);
      
    } catch (error) {
      console.error('LoginScreen: Error verifying OTP:', error);
      Alert.alert('Error', 'Invalid OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const fullPhoneNumber = countryCode + phoneNumber;
      
      // Generate and store new OTP in Firestore
      const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const otpData = {
        phoneNumber: fullPhoneNumber,
        otp: generatedOtp,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes expiry
        attempts: 0,
        deleted: false
      };
      
      await addDoc(collection(db, 'otps'), otpData);
      
      console.log('LoginScreen: Generated new OTP:', generatedOtp);
      
      Alert.alert(
        'New OTP Generated (Testing Mode)',
        `Your new OTP is: ${generatedOtp}\n\nIn production, this would be sent via SMS to ${fullPhoneNumber}`,
        [
          { text: 'OK', onPress: () => {
            setLoading(false);
          }}
        ]
      );
    } catch (error) {
      console.error('LoginScreen: Error resending OTP:', error);
      Alert.alert('Error', 'Failed to resend OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (showOtpInput) {
      await handleVerifyOtp();
    } else {
      await handleSendOtp();
    }
  };

  // Check biometric support on component mount
  useEffect(() => {
    checkBiometricSupport();
    // Load saved credentials on mount to check if user has biometric enabled
    loadSavedCredentialsForPhone();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      console.log('LoginScreen: Biometric hardware compatible:', compatible);
      
      if (compatible) {
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        console.log('LoginScreen: Biometric enrolled:', enrolled);
        
        // Get biometric type for better UI
        const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
        console.log('LoginScreen: Supported biometric types:', supportedTypes);
        
        let type = 'fingerprint';
        if (
          supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION) ||
          Platform.OS === 'ios'
        ) {
          type = 'faceid';
        }
        
        setBiometricType(type);
        setBiometricSupported(true);
        setBiometricEnrolled(enrolled);
      } else {
        setBiometricSupported(false);
        setBiometricEnrolled(false);
        setBiometricType(null);
      }
    } catch (error) {
      console.error('LoginScreen: Error checking biometric support:', error);
      setBiometricSupported(false);
      setBiometricEnrolled(false);
      setBiometricType(null);
    }
  };

  const loadSavedCredentialsForPhone = async () => {
    try {
      // 1. Check local AsyncStorage first for immediate Face ID login availability
      const cachedPhone = (await AsyncStorage.getItem('biometricUserPhone')) || 
                          (await AsyncStorage.getItem('lastLoggedInPhone'));
      const cachedDataStr = await AsyncStorage.getItem('biometricUserData');
      
      let cachedUserData = null;
      if (cachedDataStr) {
        try {
          cachedUserData = JSON.parse(cachedDataStr);
        } catch (e) {}
      }

      if (cachedPhone) {
        setSavedCredentials({
          phoneNumber: cachedPhone,
          userData: cachedUserData,
          email: cachedUserData?.email || '',
        });
        if (!phoneNumber) {
          const cleanPhone = cachedPhone.replace(/^\+977/, '');
          setPhoneNumber(cleanPhone);
        }
        console.log('LoginScreen: Loaded saved credentials from cache for:', cachedPhone);
      }

      // 2. Also check Firestore for user with biometricLoginEnabled
      const usersQuery = query(
        collection(db, 'users'),
        where('biometricLoginEnabled', '==', true)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        const userData = userSnapshot.docs[0].data();
        const effectivePhone = userData.phoneNumber || cachedPhone;
        setSavedCredentials({
          phoneNumber: effectivePhone,
          email: userData.email,
          userData: userData,
        });
        
        if (userData.biometricType) {
          setBiometricType(userData.biometricType);
        }
        
        if (effectivePhone && !phoneNumber) {
          const cleanPhone = effectivePhone.replace(/^\+977/, '');
          setPhoneNumber(cleanPhone);
        }
        console.log('LoginScreen: Found user with biometric enabled in Firestore:', effectivePhone);
      } else if (!cachedPhone) {
        console.log('LoginScreen: No user has biometric login enabled');
      }
    } catch (error) {
      console.error('LoginScreen: Error loading saved credentials for phone:', error);
    }
  };

  const loadSavedCredentials = async (userEmail) => {
    try {
      if (!userEmail) {
        setSavedCredentials(null);
        return;
      }

      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', userEmail),
        where('biometricLoginEnabled', '==', true)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        const userData = userSnapshot.docs[0].data();
        setSavedCredentials({
          phoneNumber: userData.phoneNumber,
          email: userData.email,
          userData: userData,
        });
        
        if (userData.biometricType) {
          setBiometricType(userData.biometricType);
        }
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
        Alert.alert('Not Supported', 'Face ID / Biometric authentication is not supported on this device');
        return;
      }

      if (!biometricEnrolled) {
        Alert.alert(
          'Face ID Not Enrolled', 
          'Face ID is not enrolled on this iPhone. Please go to iPhone Settings -> Face ID & Passcode to enroll your face.'
        );
        return;
      }

      // Find effective phone number:
      let effectivePhone = savedCredentials?.phoneNumber;
      if (!effectivePhone) {
        effectivePhone = await AsyncStorage.getItem('biometricUserPhone');
      }
      if (!effectivePhone) {
        effectivePhone = await AsyncStorage.getItem('lastLoggedInPhone');
      }
      if (!effectivePhone && phoneNumber) {
        effectivePhone = countryCode + phoneNumber;
      }

      // If still no phone found, check Firestore for any account with biometricLoginEnabled
      if (!effectivePhone) {
        try {
          const q = query(collection(db, 'users'), where('biometricLoginEnabled', '==', true));
          const snap = await getDocs(q);
          if (!snap.empty) {
            effectivePhone = snap.docs[0].data().phoneNumber;
          }
        } catch (e) {}
      }

      if (!effectivePhone) {
        Alert.alert(
          'Face ID Setup Required', 
          'Please enter your phone number and log in with OTP once so Face ID can be linked to your account.'
        );
        return;
      }

      setLoading(true);

      const promptMessage = (biometricType === 'faceid' || Platform.OS === 'ios')
        ? 'Scan Face ID to sign in to Smart Wallet' 
        : 'Use biometric authentication to sign in';
      
      let result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage,
        fallbackLabel: '',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });

      // If Expo Go or iOS requires usage description for strict biometric-only mode,
      // fall back to standard authentication so Face ID camera prompt opens directly in Expo Go!
      if (!result.success && result.error === 'missing_usage_description') {
        console.log('LoginScreen: Retrying Face ID with standard mode for Expo Go compatibility...');
        result = await LocalAuthentication.authenticateAsync({
          promptMessage: promptMessage,
          cancelLabel: 'Cancel',
          disableDeviceFallback: false,
        });
      }

      console.log('LoginScreen: Biometric auth result:', result);

      if (result.success) {
        console.log('LoginScreen: Biometric authentication successful');
        
        let targetUserData = savedCredentials?.userData || null;

        if (!targetUserData) {
          try {
            const cachedStr = await AsyncStorage.getItem('biometricUserData');
            if (cachedStr) targetUserData = JSON.parse(cachedStr);
          } catch (e) {}
        }

        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', effectivePhone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            targetUserData = userSnapshot.docs[0].data();
            await AsyncStorage.setItem('biometricUserData', JSON.stringify(targetUserData));
            await AsyncStorage.setItem('biometricUserPhone', effectivePhone);
            await AsyncStorage.setItem('lastLoggedInPhone', effectivePhone);
            await AsyncStorage.setItem('biometricEnabled', 'true');
          }
        } catch (err) {
          console.log('LoginScreen: Firestore fetch error during Face ID login:', err);
        }

        const finalUserData = targetUserData || { phoneNumber: effectivePhone };

        setLoading(false);
        navigation.replace('Dashboard', { 
          phoneNumber: effectivePhone,
          userData: finalUserData,
          isBiometricLogin: true
        });
      } else {
        setLoading(false);
        if (result.error !== 'user_cancel' && result.error !== 'system_cancel') {
          let errorMessage = 'Face ID was not recognized. Please try again.';
          if (result.error === 'lockout') {
            errorMessage = 'Face ID is temporarily locked. Please unlock with phone passcode or log in with OTP.';
          } else if (result.error === 'not_enrolled') {
            errorMessage = 'Face ID is not enrolled on this iPhone. Please check Settings.';
          }
          Alert.alert('Face ID', errorMessage);
        }
      }
    } catch (error) {
      console.error('LoginScreen: Biometric login error:', error);
      setLoading(false);
      Alert.alert('Error', error.message || 'Face ID error');
    }
  };

  const enableBiometricLogin = async () => {
    // This function is no longer used since we removed email/password login
    // Biometric login is now enabled via enableBiometricLoginAfterLogin after OTP verification
    console.log('LoginScreen: enableBiometricLogin called but not used in phone/OTP flow');
  };

  const checkAndOfferBiometricSetup = async () => {
    try {
      // Check if biometric hardware is available
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = compatible ? await LocalAuthentication.isEnrolledAsync() : false;

      // Get biometric type for better messaging
      let type = null;
      if (compatible) {
        const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          type = 'faceid';
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          type = 'fingerprint';
        }
      }

      // For phone-based auth, check if user has already enabled biometric login
      // We'll check this after successful login in enableBiometricLoginAfterLogin
      console.log('LoginScreen: Biometric check - compatible:', compatible, 'enrolled:', enrolled);

      // Only request location/notification permissions if needed
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      const { status: notificationStatus } = await Notifications.requestPermissionsAsync();
      console.log('LoginScreen: Location permission status:', locationStatus);
      console.log('LoginScreen: Notification permission status:', notificationStatus);

      // Only show dialog if biometric is available
      if (compatible && enrolled) {
        const biometricName = type === 'faceid' ? 'Face ID' : 'fingerprint';
        Alert.alert(
          `Enable ${biometricName} Login?`,
          `Would you like to enable ${biometricName} login for faster access to your account?`,
          [
            {
              text: 'Not Now',
              onPress: () => console.log('LoginScreen: User declined biometric setup')
            },
            {
              text: 'Enable',
              onPress: () => enableBiometricLoginAfterLogin(fullPhoneNumber, type)
            }
          ]
        );
      }
    } catch (error) {
      console.error('LoginScreen: Error in biometric setup check:', error);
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
        // Skip biometric setup in this function since we don't have phone number
        results.push('⚠️ Biometric login - Enable from login screen');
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
      // Skip biometric setup in this function since we don't have phone number
      Alert.alert('Info', 'Please enable biometric login from the login screen after successful authentication');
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

  const enableBiometricLoginAfterLogin = async (phoneNumber, type) => {
    try {
      const promptMessage = type === 'faceid' 
        ? 'Look at your device to enable Face ID login' 
        : 'Use your fingerprint to enable biometric login';
      
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage,
        fallbackLabel: '',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });

      if (result.success) {
        // Save biometric preference to Firestore using phone number
        const usersQuery = query(
          collection(db, 'users'),
          where('phoneNumber', '==', phoneNumber)
        );
        const userSnapshot = await getDocs(usersQuery);
        
        if (!userSnapshot.empty) {
          const userDoc = userSnapshot.docs[0];
          const userData = userDoc.data();
          await setDoc(doc(db, 'users', userDoc.id), {
            ...userDoc.data(),
            biometricLoginEnabled: true,
            biometricEnabledAt: new Date(),
            biometricType: type
          }, { merge: true });
          
          // Set savedCredentials to make biometric button appear immediately
          setSavedCredentials({ 
            phoneNumber: phoneNumber,
            email: userData.email 
          });
          
          const successMessage = type === 'faceid' 
            ? 'Face ID login has been enabled for your account'
            : 'Biometric login has been enabled for your account';
          Alert.alert('Success', successMessage);
        }
      } else {
        console.log('LoginScreen: Biometric verification failed');
        Alert.alert('Verification Failed', 'Biometric verification failed. Please try again.');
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
      navigation.replace('GetStarted');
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
            <Text style={styles.authSubtitle}>Sign in with your phone number</Text>

            {/* Phone/OTP Login */}
            {!showOtpInput ? (
              <>
                <View style={styles.inputContainer}>
                  <View style={styles.phoneInputContainer}>
                    <Text style={styles.countryCode}>{countryCode}</Text>
                    <TextInput
                      style={styles.phoneInput}
                      placeholder="98XXXXXXXX"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      value={phoneNumber}
                      onChangeText={setPhoneNumber}
                      keyboardType="phone-pad"
                      maxLength={10}
                    />
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.inputContainer}>
                  <Ionicons name="key" size={20} color="#fff" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 4-digit OTP"
                    placeholderTextColor="rgba(255,255,255,0.7)"
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                </View>
                <View style={styles.resendOtpContainer}>
                  <Text style={styles.resendOtpText}>Didn't receive code? </Text>
                  <TouchableOpacity onPress={handleResendOtp} disabled={loading}>
                    <Text style={styles.resendOtpLink}>Resend OTP</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <View style={styles.loginButtonContainer}>
              <TouchableOpacity 
                style={styles.authButton} 
                onPress={handleLogin} 
                disabled={loading}
              >
                <Text style={styles.authButtonText}>
                  {loading 
                    ? 'Processing...' 
                    : (showOtpInput ? 'Verify OTP' : 'Login')
                  }
                </Text>
              </TouchableOpacity>
              
              {/* Face ID / Biometric login button */}
              {biometricSupported && biometricEnrolled && (
                <TouchableOpacity 
                  style={styles.biometricIconButton} 
                  onPress={handleBiometricLogin}
                  disabled={loading}
                  accessibilityLabel="Sign in with Face ID"
                >
                  <View style={styles.faceRecognitionFrame}>
                    {/* Top-left corner */}
                    <View style={[styles.cornerBracket, styles.topLeft]} />
                    {/* Top-right corner */}
                    <View style={[styles.cornerBracket, styles.topRight]} />
                    {/* Bottom-left corner */}
                    <View style={[styles.cornerBracket, styles.bottomLeft]} />
                    {/* Bottom-right corner */}
                    <View style={[styles.cornerBracket, styles.bottomRight]} />
                    
                    {/* Face */}
                    <View style={styles.faceContainer}>
                      {/* Eyes */}
                      <View style={[styles.eye, styles.leftEye]} />
                      <View style={[styles.eye, styles.rightEye]} />
                      {/* Nose */}
                      <View style={styles.nose} />
                      {/* Smile */}
                      <View style={styles.smile} />
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.resetOnboardingButton} onPress={handleResetOnboarding}>
              <Text style={styles.resetOnboardingText}>Reset</Text>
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
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 15,
  },
  resetOnboardingText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 10,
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
  // Phone Input Styles
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  countryCode: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  phoneInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 15,
  },
  // OTP Styles
  resendOtpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 10,
  },
  resendOtpText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  resendOtpLink: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  faceRecognitionFrame: {
    width: 32,
    height: 32,
    backgroundColor: '#fff',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#667eea',
    position: 'relative',
  },
  cornerBracket: {
    position: 'absolute',
    backgroundColor: '#667eea',
  },
  topLeft: {
    top: 2,
    left: 2,
    width: 8,
    height: 8,
    borderTopLeftRadius: 2,
  },
  topRight: {
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderTopRightRadius: 2,
  },
  bottomLeft: {
    bottom: 2,
    left: 2,
    width: 8,
    height: 8,
    borderBottomLeftRadius: 2,
  },
  bottomRight: {
    bottom: 2,
    right: 2,
    width: 8,
    height: 8,
    borderBottomRightRadius: 2,
  },
  faceContainer: {
    position: 'absolute',
    width: 16,
    height: 16,
  },
  eye: {
    position: 'absolute',
    width: 3,
    height: 3,
    backgroundColor: '#667eea',
    borderRadius: 1.5,
  },
  leftEye: {
    top: 4,
    left: 3,
  },
  rightEye: {
    top: 4,
    right: 3,
  },
  nose: {
    position: 'absolute',
    width: 2,
    height: 2,
    backgroundColor: '#667eea',
    borderRadius: 1,
    top: 7,
    left: 7,
  },
  smile: {
    position: 'absolute',
    width: 8,
    height: 4,
    borderBottomWidth: 2,
    borderBottomColor: '#667eea',
    borderRadius: 4,
    bottom: 2,
    left: 4,
  },
});

export default LoginScreen;
