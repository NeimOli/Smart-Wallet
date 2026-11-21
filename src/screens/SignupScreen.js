import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { addDoc, collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { useRef, useState } from 'react';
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
import { db } from '../firebase/config';

const { width } = Dimensions.get('window');

const SignupScreen = ({ navigation }) => {
  // Phone/OTP states
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [countryCode, setCountryCode] = useState('+977');
  
  // Common states
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const showTermsAndConditions = () => {
    Alert.alert(
      'Terms and Conditions',
      'Smart Wallet Terms and Conditions\n\n' +
      '1. Account Security: You are responsible for maintaining the confidentiality of your account credentials.\n\n' +
      '2. Data Privacy: We collect and process your personal information in accordance with our Privacy Policy.\n\n' +
      '3. Transaction Accuracy: You are responsible for ensuring the accuracy of all transactions.\n\n' +
      '4. Prohibited Activities: Use of this service for illegal activities is strictly prohibited.\n\n' +
      '5. Service Availability: We strive to maintain service availability but cannot guarantee 100% uptime.\n\n' +
      '6. Limitation of Liability: Our liability is limited to the extent permitted by law.\n\n' +
      '7. Terms Modification: We reserve the right to modify these terms at any time.\n\n' +
      'By using Smart Wallet, you agree to these terms and conditions.',
      [
        { text: 'Decline', style: 'cancel' },
        { text: 'Accept', onPress: () => setAcceptedTerms(true) }
      ]
    );
  };

  // Phone/OTP Authentication Functions
  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const fullPhoneNumber = countryCode + phoneNumber.trim();
      const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const otpData = {
        phoneNumber: fullPhoneNumber,
        otp: generatedOtp,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min expiry
        attempts: 0,
        deleted: false
      };
      await addDoc(collection(db, 'otps'), otpData);
      setOtpSent(true);
      setShowOtpInput(true);
      setLoading(false);
      Alert.alert(
        'New OTP Generated (Testing Mode)',
        `Your new OTP is: ${generatedOtp}\n\nIn production, this would be sent via SMS to ${fullPhoneNumber}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('SignupScreen: Error resending OTP:', error);
      Alert.alert('Error', 'Failed to resend OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    // Terms and conditions validation
    if (!acceptedTerms) {
      Alert.alert('Error', 'Please accept the Terms and Conditions to continue');
      return;
    }

    await handlePhoneSignup();
  };

  const handlePhoneSignup = async () => {
    // Validation for phone signup
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phoneNumber.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    // Phone number validation
    const nepalPhoneRegex = /^[9][6-9]\d{8}$/;
    if (!nepalPhoneRegex.test(phoneNumber.trim())) {
      Alert.alert('Error', 'Please enter a valid Nepal phone number (e.g., 98XXXXXXXX)');
      return;
    }

    if (!showOtpInput) {
      // Send OTP
      setLoading(true);
      try {
        const fullPhoneNumber = countryCode + phoneNumber.trim();
        const cleanEmail = email.trim().toLowerCase();
        console.log('SignupScreen: Sending OTP to:', fullPhoneNumber);
        
        // Check if phone number already exists
        const usersQuery = query(
          collection(db, 'users'),
          where('phoneNumber', '==', fullPhoneNumber)
        );
        const userSnapshot = await getDocs(usersQuery);
        
        if (!userSnapshot.empty) {
          Alert.alert('Account Exists', 'An account with this phone number already exists. Please login instead.');
          setLoading(false);
          return;
        }

        // Check if email already exists
        const emailQuery = query(
          collection(db, 'users'),
          where('email', '==', cleanEmail)
        );
        const emailSnapshot = await getDocs(emailQuery);
        if (!emailSnapshot.empty) {
          Alert.alert('Account Exists', 'An account with this email address already exists. Please login instead.');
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
        
        await addDoc(collection(db, 'otps'), otpData);
        
        console.log('SignupScreen: Generated OTP:', generatedOtp);
        
        // Reveal OTP input immediately
        setOtpSent(true);
        setShowOtpInput(true);
        setLoading(false);

        Alert.alert(
          'OTP Generated (Testing Mode)',
          `Your OTP is: ${generatedOtp}\n\nIn production, this would be sent via SMS to ${fullPhoneNumber}`,
          [
            { text: 'OK', onPress: () => {
              setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
            }}
          ]
        );
      } catch (error) {
        console.error('SignupScreen: Error sending OTP:', error);
        Alert.alert('Error', 'Failed to send OTP. Please try again.');
        setLoading(false);
      }
    } else {
      // Verify OTP and create account
      const cleanOtp = otp.trim();
      if (!cleanOtp || cleanOtp.length < 4) {
        Alert.alert('Error', 'Please enter a valid 4-digit OTP');
        return;
      }

      setLoading(true);
      try {
        console.log('SignupScreen: Verifying OTP:', cleanOtp);
        
        const fullPhoneNumber = countryCode + phoneNumber.trim();
        
        // Query OTP from Firestore
        const otpQuery = query(
          collection(db, 'otps'),
          where('phoneNumber', '==', fullPhoneNumber),
          where('otp', '==', cleanOtp),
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
        // Firestore Timestamp has .toDate(); plain JS Date stored as object falls back to new Date()
        const expiresAt = otpData.expiresAt?.toDate
          ? otpData.expiresAt.toDate()
          : new Date(otpData.expiresAt);
        
        if (now > expiresAt) {
          Alert.alert('OTP Expired', 'The OTP has expired. Please request a new one.');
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
        
        // Mark used OTP as deleted
        const otpRef = doc(db, 'otps', otpDoc.id);
        await setDoc(otpRef, { deleted: true }, { merge: true });
        
        // Create user with phone number (skip Firebase Auth since functions aren't available)
        // Generate a unique ID for the user
        const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const newUserDoc = {
          uid: userId,
          firstName: firstName.trim(),
          middleName: middleName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          phoneNumber: fullPhoneNumber,
          createdAt: new Date(),
          isPhoneSignup: true
        };
        
        await addDoc(collection(db, 'users'), newUserDoc);

        // Save session so user stays logged in & hasSeenOnboarding prevents GetStarted on next open
        await AsyncStorage.setItem('hasSeenOnboarding', 'true');
        await AsyncStorage.setItem('lastLoggedInPhone', fullPhoneNumber);
        await AsyncStorage.setItem('biometricUserPhone', fullPhoneNumber);
        await AsyncStorage.setItem('biometricUserData', JSON.stringify(newUserDoc));

        Alert.alert(
          'Success', 
          'Account created successfully!',
          [
            {
              text: 'Continue',
              onPress: () => {
                navigation.replace('Dashboard', { 
                  phoneNumber: fullPhoneNumber,
                  userData: newUserDoc
                });
              }
            }
          ]
        );
      } catch (error) {
        console.error('SignupScreen: Error in phone signup:', error);
        Alert.alert('Error', 'Failed to create account. Please try again.');
        setLoading(false);
      }
    }
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContainer}>
          <View style={styles.logoContainer}>
            <Ionicons name="wallet" size={80} color="#fff" />
            <Text style={styles.title}>Smart Wallet</Text>
            <Text style={styles.subtitle}>Create your account</Text>
          </View>

          <View style={styles.authContainer}>
            <Text style={styles.authTitle}>Sign Up</Text>
            <Text style={styles.authSubtitle}>Join us to track your expenses</Text>

            {/* Common Fields */}
            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color="#fff" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="First Name"
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color="#fff" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Middle Name (Optional)"
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={middleName}
                onChangeText={setMiddleName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color="#fff" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Last Name"
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="mail" size={20} color="#fff" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email Address"
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Phone Number Field */}
            <View style={styles.inputContainer}>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.countryCode}>{countryCode}</Text>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="98XXXXXXXX"
                  placeholderTextColor="rgba(255,255,255,0.7)"
                  value={phoneNumber}
                  onChangeText={(val) => {
                    setPhoneNumber(val);
                    if (showOtpInput) setShowOtpInput(false);
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!loading}
                />
              </View>
            </View>

            {/* OTP Input Field */}
            {showOtpInput && (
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
                    autoFocus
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

            {/* Terms and Conditions */}
            <View style={styles.termsContainer}>
              <TouchableOpacity 
                style={styles.checkboxContainer} 
                onPress={() => setAcceptedTerms(!acceptedTerms)}
              >
                <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
                  {acceptedTerms && <Ionicons name="checkmark" size={16} color="#fff" />}
                </View>
              </TouchableOpacity>
              <Text style={styles.termsText}>
                I agree to the{' '}
                <Text style={styles.termsLink} onPress={showTermsAndConditions}>
                  Terms and Conditions
                </Text>
              </Text>
            </View>

            <TouchableOpacity style={styles.authButton} onPress={handleSignup} disabled={loading}>
              <Text style={styles.authButtonText}>
                {loading 
                  ? 'Processing...' 
                  : (showOtpInput ? 'Verify & Create Account' : 'Send OTP')
                }
              </Text>
            </TouchableOpacity>

            <View style={styles.switchContainer}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.switchLink}>Sign In</Text>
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
    marginBottom: 30,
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
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 15,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  eyeIcon: {
    position: 'absolute',
    right: 15,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 15,
  },
  authButton: {
    backgroundColor: '#fff',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 20,
  },
  authButtonText: {
    color: '#667eea',
    fontSize: 18,
    fontWeight: 'bold',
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
  // Terms and Conditions Styles
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 15,
    paddingHorizontal: 5,
  },
  checkboxContainer: {
    marginRight: 10,
    marginTop: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  termsText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 20,
  },
  termsLink: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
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
});

export default SignupScreen;
