import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts as usePoppins,
} from '@expo-google-fonts/poppins';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import { signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import QRCode from 'react-native-qrcode-svg';
import SmartyChatModal from '../components/SmartyChatModal';
import { useTheme } from '../contexts/ThemeContext';
import { auth, db } from '../firebase/config';
import { deleteUserByEmail } from '../utils/deleteUser';
import notificationService from '../utils/notifications';
import { downloadReceiptPdf } from '../utils/receiptPdf';
import { getTranslator } from '../utils/translations';

const DashboardScreen = ({ navigation, route }) => {
  const { themeMode, updateTheme, isDarkMode, isDark = isDarkMode, colors, systemColorScheme } = useTheme();

  const styles = getStyles(colors, isDarkMode);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('eSewa');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Send money states
  const [sendAmount, setSendAmount] = useState('');
  const [sendRecipient, setSendRecipient] = useState('');
  const [sendNote, setSendNote] = useState('');
  const [sendMethod, setSendMethod] = useState('eSewa');
  const [sendProcessing, setSendProcessing] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [lastSentTx, setLastSentTx] = useState(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [transactionPin, setTransactionPin] = useState('');
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [showSetPinModal, setShowSetPinModal] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [createPinError, setCreatePinError] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientUserId, setRecipientUserId] = useState(null);
  const [recipientPushToken, setRecipientPushToken] = useState(null);
  const [isCheckingRecipient, setIsCheckingRecipient] = useState(false);
  const [sendStep, setSendStep] = useState(1); // 1: Phone, 2: Amount, 3: Purpose, 4: Confirm, 5: PIN Verification
  const [amountDisplay, setAmountDisplay] = useState('0'); // For dial pad display
  const [sendPurpose, setSendPurpose] = useState(''); // Purpose field
  const [sendRemarks, setSendRemarks] = useState(''); // Remarks field
  const [showPurposeDropdown, setShowPurposeDropdown] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  // Spending alert states
  const [lastAlertDate, setLastAlertDate] = useState(null);

  // Device synchronization states
  const [deviceId, setDeviceId] = useState(null);
  const [isFirstTimeDevice, setIsFirstTimeDevice] = useState(false);

  // Time-based greeting states
  const [greeting, setGreeting] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankNumber, setBankNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [loading, setLoading] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [qrCodeData, setQrCodeData] = useState('');
  // Camera permission managed via expo-camera hook
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isBiometricLogin, setIsBiometricLogin] = useState(false);
  const [biometricType, setBiometricType] = useState(null); // 'faceid', 'fingerprint', or null
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showSendMoneyModal, setShowSendMoneyModal] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [scannerMode, setScannerMode] = useState('scan'); // 'scan' or 'receive'

  // Analytics states
  const [spendingByCategory, setSpendingByCategory] = useState({});
  const [monthlyBudget, setMonthlyBudget] = useState(1000);
  const [budgetInputText, setBudgetInputText] = useState('1000');
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const analyticsScrollRef = useRef(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [showSmartyModal, setShowSmartyModal] = useState(false);

  // Language states
  const [selectedLanguage, setSelectedLanguage] = useState('nepali');
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);

  // Translation function from shared translations
  const t = getTranslator(selectedLanguage);

  // Nepali languages data
  const nepaliLanguages = [
    { code: 'nepali', name: 'नेपाली', englishName: 'Nepali' },
    { code: 'nepali_newari', name: 'नेपाली (नेवारी)', englishName: 'Nepali (Newari)' },
    { code: 'maithili', name: 'मैथिली', englishName: 'Maithili' },
    { code: 'bhojpuri', name: 'भोजपुरी', englishName: 'Bhojpuri' },
    { code: 'tamang', name: 'तामाङ', englishName: 'Tamang' },
    { code: 'sherpa', name: 'शेर्पा', englishName: 'Sherpa' },
    { code: 'magar', name: 'मगर', englishName: 'Magar' },
    { code: 'awadhi', name: 'अवधी', englishName: 'Awadhi' },
    { code: 'limbu', name: 'लिम्बु', englishName: 'Limbu' },
    { code: 'rajbanshi', name: 'राजबंशी', englishName: 'Rajbanshi' },
    { code: 'english', name: 'English', englishName: 'English' }
  ];

  // Helper to reliably retrieve current user's ID across all login methods
  const getEffectiveUserId = () => {
    return (
      userProfile?.uid ||
      user?.uid ||
      route.params?.userData?.uid ||
      route.params?.biometricUser?.uid ||
      auth?.currentUser?.uid ||
      null
    );
  };

  // Helper to reliably retrieve current user's phone number
  const getEffectivePhoneNumber = () => {
    return (
      phoneNumber ||
      userProfile?.phoneNumber ||
      user?.phoneNumber ||
      route.params?.phoneNumber ||
      route.params?.userData?.phoneNumber ||
      null
    );
  };

  // Calculate spending analytics
  const calculateAnalytics = (expensesData = null, customBudget = null) => {
    const expensesToAnalyze = expensesData || expenses;
    const effectiveBudget = (customBudget !== null && customBudget !== undefined) ? customBudget : monthlyBudget;
    console.log('Analytics: Calculating analytics with expenses:', expensesToAnalyze?.length || 0);

    if (!expensesToAnalyze || expensesToAnalyze.length === 0) {
      console.log('Analytics: No expenses data available');
      return {
        totalSpent: 0,
        totalIncome: 0,
        netBalance: 0,
        categoryBreakdown: {},
        topCategories: [],
        spendingTrend: 'stable',
        budgetUtilization: 0,
        averageDailySpending: 0,
        transactionCount: 0,
        last7DaysData: { labels: [], datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }] }
      };
    }

    const categoryTotals = {};
    let totalSpent = 0;
    let totalIncome = 0;
    let transactionCount = 0;

    expensesToAnalyze.forEach(expense => {
      const amount = parseFloat(expense.amount) || 0;
      const category = expense.category || 'Other';
      const type = expense.type || 'expense';

      if (!categoryTotals[category]) {
        categoryTotals[category] = { spent: 0, count: 0, income: 0 };
      }

      if (type === 'expense') {
        categoryTotals[category].spent += amount;
        categoryTotals[category].count++;
        totalSpent += amount;
      } else if (type === 'income') {
        categoryTotals[category].income += amount;
        categoryTotals[category].count++;
        totalIncome += amount;
      }
      transactionCount++;
    });

    const budgetUtilization = effectiveBudget > 0 ? (totalSpent / effectiveBudget) * 100 : 0;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentExpenses = expensesToAnalyze.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= thirtyDaysAgo && expense.type === 'expense';
    });

    const averageDailySpending = recentExpenses.length > 0
      ? recentExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0) / 30
      : 0;

    const topCategories = Object.entries(categoryTotals)
      .filter(([category, data]) => data.spent > 0)
      .sort(([, a], [, b]) => b.spent - a.spent)
      .slice(0, 5)
      .map(([category, data]) => ({
        category,
        amount: data.spent,
        percentage: totalSpent > 0 ? (data.spent / totalSpent) * 100 : 0,
        count: data.count
      }));

    const spendingTrend = transactionCount > 1 ? 'increasing' : 'stable';

    const analyticsData = {
      totalSpent,
      totalIncome,
      netBalance: totalIncome - totalSpent,
      categoryBreakdown: categoryTotals,
      topCategories,
      spendingTrend,
      budgetUtilization,
      averageDailySpending,
      transactionCount: expensesToAnalyze.length,
      last7DaysData: {
        labels: Array.from({ length: 7 }).map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          return days[d.getDay()];
        }),
        datasets: [{
          data: Array.from({ length: 7 }).map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            d.setHours(0, 0, 0, 0);
            const nextD = new Date(d);
            nextD.setDate(d.getDate() + 1);

            return expensesToAnalyze.filter(exp => {
              if (exp.type !== 'expense') return false;
              const expDate = new Date(exp.date);
              return expDate >= d && expDate < nextD;
            }).reduce((sum, exp) => sum + parseFloat(exp.amount || 0), 0);
          })
        }]
      }
    };

    console.log('Analytics: Final analytics data:', analyticsData);
    return analyticsData;
  };

  // Refresh analytics function
  const refreshAnalytics = () => {
    console.log('DashboardScreen: Refreshing analytics...');
    const analytics = calculateAnalytics(expenses, monthlyBudget);
    setAnalyticsData(analytics);
    setSpendingByCategory(analytics.categoryBreakdown);
    console.log('DashboardScreen: Analytics refreshed:', analytics);
  };

  // Keep analytics synchronized whenever expenses or monthlyBudget changes
  useEffect(() => {
    if (expenses) {
      const analytics = calculateAnalytics(expenses, monthlyBudget);
      setAnalyticsData(analytics);
      setSpendingByCategory(analytics.categoryBreakdown);
    }
  }, [expenses, monthlyBudget]);

  // Refresh analytics after a transaction write so the UI reflects the latest data.
  // loadExpenses() is always awaited before this, so we only need to
  // recalculate from the already-updated expenses state — no second Firestore fetch.
  const triggerAutoRefresh = () => {
    setTimeout(() => {
      refreshAnalytics();
      console.log('DashboardScreen: Analytics refreshed after task completion');
    }, 300); // short delay so React has committed the new expenses state
  };

  const categories = [
    { id: 'Food', name: '🍔 Food', color: '#FF6B6B' },
    { id: 'Transport', name: '🚗 Transport', color: '#4ECDC4' },
    { id: 'Shopping', name: '🛍️ Shopping', color: '#45B7D1' },
    { id: 'Entertainment', name: '🎬 Entertainment', color: '#96CEB4' },
    { id: 'Bills', name: '📄 Bills', color: '#FFEAA7' },
    { id: 'Health', name: '🏥 Health', color: '#DDA0DD' },
    { id: 'Transfer', name: '💸 Transfer', color: '#6366F1' },
    { id: 'Income', name: '💰 Income', color: '#10B981' },
    { id: 'Other', name: '📦 Other', color: '#B8B8B8' },
    { id: 'Coffee', name: '☕ Coffee', color: '#8B4513' },
    { id: 'Snacks', name: '🍪 Snacks', color: '#FFA500' },
    { id: 'Parking', name: '🅿️ Parking', color: '#4682B4' },
    { id: 'Tips', name: '💰 Tips', color: '#32CD32' },
    { id: 'Misc', name: '🔧 Misc', color: '#708090' },
    { id: 'Phone', name: '📱 Phone', color: '#9370DB' },
    { id: 'Water', name: '💧 Water', color: '#00CED1' }
  ];

  const purposeCategories = [
    { id: 'gift', name: '🎁 Gift', emoji: '🎁' },
    { id: 'food', name: '🍽️ Food & Dining', emoji: '🍽️' },
    { id: 'shopping', name: '🛍️ Shopping', emoji: '🛍️' },
    { id: 'transport', name: '🚗 Transportation', emoji: '🚗' },
    { id: 'bills', name: '📄 Bills & Utilities', emoji: '📄' },
    { id: 'health', name: '🏥 Healthcare', emoji: '🏥' },
    { id: 'education', name: '📚 Education', emoji: '📚' },
    { id: 'entertainment', name: '🎬 Entertainment', emoji: '🎬' },
    { id: 'personal', name: '👤 Personal', emoji: '👤' },
    { id: 'business', name: '💼 Business', emoji: '💼' },
    { id: 'emergency', name: '🚨 Emergency', emoji: '🚨' },
    { id: 'other', name: '📦 Other', emoji: '📦' }
  ];

  const paymentMethods = [
    { id: 'eSewa', name: 'eSewa', icon: '💳', color: '#6366F1' },
    { id: 'Bank', name: 'Bank Transfer', icon: '🏦', color: '#F59E0B' }
  ];

  const [poppinsLoaded] = usePoppins({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    let unsubscribeAuth = null;

    const initScreen = async () => {
      // 1. Check if user credentials passed via navigation params
      if (route.params?.phoneNumber && route.params?.userData) {
        console.log('DashboardScreen: Phone/OTP login detected', route.params.phoneNumber);
        setIsBiometricLogin(false);
        setUser(route.params.userData);
        setUserProfile(route.params.userData);
        setPhoneNumber(route.params.phoneNumber);
        loadUserProfileByPhone(route.params.phoneNumber);
        loadExpenses();
        checkDeviceSync();
      }
      else if (route.params?.isBiometricLogin && route.params?.phoneNumber && route.params?.userData) {
        console.log('DashboardScreen: Biometric login detected', route.params.phoneNumber);
        setIsBiometricLogin(true);
        setUser(route.params.userData);
        setUserProfile(route.params.userData);
        setPhoneNumber(route.params.phoneNumber);
        loadUserProfileByPhone(route.params.phoneNumber);
        loadExpenses();
        checkDeviceSync();
      }
      else if (route.params?.biometricUser) {
        console.log('DashboardScreen: Biometric login detected (old format)', route.params.biometricUser);
        setIsBiometricLogin(true);
        setUser(route.params.biometricUser);
        loadUserProfile(route.params.biometricUser);
        loadExpenses(route.params.biometricUser);
        checkDeviceSync();
      }
      else {
        // 2. On app reload/refresh: restore session from local AsyncStorage
        const cachedPhone = (await AsyncStorage.getItem('lastLoggedInPhone')) || (await AsyncStorage.getItem('biometricUserPhone'));
        const cachedDataStr = await AsyncStorage.getItem('biometricUserData');
        let restoredData = null;
        if (cachedDataStr) {
          try {
            restoredData = JSON.parse(cachedDataStr);
          } catch (e) { }
        }

        if (cachedPhone || restoredData) {
          console.log('DashboardScreen: Restored user session from local storage:', cachedPhone);
          if (restoredData) {
            setUser(restoredData);
            setUserProfile(restoredData);
          }
          if (cachedPhone) {
            setPhoneNumber(cachedPhone);
            await loadUserProfileByPhone(cachedPhone);
          }
          await loadExpenses();
          checkDeviceSync();
        } else {
          // 3. Fallback to Firebase auth if any
          unsubscribeAuth = auth?.onAuthStateChanged((user) => {
            if (user) {
              setUser(user);
              loadUserProfile();
              loadExpenses();
              checkDeviceSync();
            } else {
              console.log('DashboardScreen: No saved session found');
            }
          });
        }
      }
    };

    initScreen();

    // Load last spending alert date
    loadLastAlertDate();

    // Load budget from storage
    loadBudgetFromStorage();

    // Load saved language from storage
    loadLanguageFromStorage();
    loadTransactionPin();

    // Update greeting based on current time
    setGreeting(getTimeBasedGreeting());

    // Load show balance preference
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('showBalancePreference');
        if (stored !== null) setShowBalance(stored === 'true');
      } catch (e) { }
    })();

    // Check biometric support
    checkBiometricSupport();

    return () => {
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      const phone = getEffectivePhoneNumber() || (await AsyncStorage.getItem('lastLoggedInPhone')) || (await AsyncStorage.getItem('biometricUserPhone'));
      if (phone) {
        await loadUserProfileByPhone(phone);
      }
      await loadExpenses();
    } catch (e) {
      console.warn('DashboardScreen: Refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleShowBalance = async () => {
    const next = !showBalance;
    setShowBalance(next);
    try {
      await AsyncStorage.setItem('showBalancePreference', next.toString());
    } catch (e) { }
  };

  useEffect(() => {
    if (userProfile) {
      loadBiometricSettings();
    }
  }, [userProfile]);

  // Register device push token in user's profile for remote alerts
  const registerUserPushToken = async (userId, userPhone) => {
    try {
      if (Platform.OS === 'web') return;
      const { status } = await Notifications.getPermissionsAsync();
      let perm = status;
      if (perm !== 'granted') {
        const req = await Notifications.requestPermissionsAsync();
        perm = req.status;
      }
      if (perm === 'granted') {
        const tokenRes = await Notifications.getExpoPushTokenAsync().catch(() => null);
        if (tokenRes?.data) {
          const pushToken = tokenRes.data;
          console.log('DashboardScreen: Registered Expo push token:', pushToken);
          const usersRef = collection(db, 'users');
          const q = userId
            ? query(usersRef, where('uid', '==', userId))
            : query(usersRef, where('phoneNumber', '==', userPhone));
          const snap = await getDocs(q);
          if (!snap.empty) {
            await updateDoc(doc(db, 'users', snap.docs[0].id), {
              pushToken: pushToken,
              lastTokenUpdate: new Date().toISOString()
            });
          }
        }
      }
    } catch (err) {
      console.log('DashboardScreen: Push token registration notice:', err?.message);
    }
  };

  // Real-time listener for incoming transactions & push notification on receiver device
  useEffect(() => {
    let resolvedId = getEffectiveUserId();
    const phone = getEffectivePhoneNumber();

    if (!resolvedId && !phone) return;

    let unsubscribe = () => { };
    let isInitialMount = true;

    const setupRealtimeTransactions = async () => {
      let activeUserId = resolvedId;
      if (!activeUserId && phone) {
        try {
          const uSnap = await getDocs(query(collection(db, 'users'), where('phoneNumber', '==', phone)));
          if (!uSnap.empty) {
            activeUserId = uSnap.docs[0].data()?.uid || uSnap.docs[0].id;
          }
        } catch (e) { }
      }

      if (!activeUserId) return;

      registerUserPushToken(activeUserId, phone);

      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', activeUserId)
      );

      unsubscribe = onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach(docSnap => {
          list.push({ id: docSnap.id, ...docSnap.data() });
        });
        list.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
        setExpenses(list);

        // Notify receiver for newly added incoming transfers in real time
        if (!isInitialMount) {
          snapshot.docChanges().forEach(async (change) => {
            if (change.type === 'added') {
              const data = change.doc.data();
              if (data.type === 'income') {
                const amount = parseFloat(data.amount || 0);
                const sender = data.senderName || 'SmartWallet User';

                // Play sound and display device notification
                await notificationService.showNotification(
                  '💰 Money Received!',
                  `You received Rs.${amount.toFixed(2)} from ${sender}`,
                  { data: { type: 'transaction', transactionType: 'credit', amount } }
                );

                Alert.alert(
                  '💰 Money Received!',
                  `You have received Rs.${amount.toFixed(2)} from ${sender}! Your wallet balance has been updated.`,
                  [{ text: 'Great!' }]
                );
              }
            }
          });
        }
        isInitialMount = false;
      }, (err) => {
        console.warn('Real-time transactions listener notice:', err?.message);
      });
    };

    setupRealtimeTransactions();

    return () => unsubscribe();
  }, [userProfile?.uid, phoneNumber]);

  const loadTransactionPin = async () => {
    try {
      const savedPin = await AsyncStorage.getItem('userTransactionPin');
      if (savedPin) {
        setTransactionPin(savedPin);
      }
    } catch (e) {
      console.log('Error loading transaction PIN:', e);
    }
  };

  const loadLanguageFromStorage = async () => {
    try {
      const storedLanguage = await AsyncStorage.getItem('selectedLanguage');
      if (storedLanguage) {
        setSelectedLanguage(storedLanguage);
      }
    } catch (error) {
      console.log('Error loading language:', error);
    }
  };

  const loadUserProfile = async (biometricUser = null) => {
    try {
      const userEmail = biometricUser?.email || auth?.currentUser?.email || userProfile?.email;
      const userId = biometricUser?.uid || auth?.currentUser?.uid || userProfile?.uid;

      if (!userEmail) {
        console.log('DashboardScreen: No user email available for profile loading');
        return;
      }

      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', userEmail)
      );
      const userSnapshot = await getDocs(usersQuery);

      if (!userSnapshot.empty) {
        const uDoc = userSnapshot.docs[0];
        const userData = uDoc.data();
        userData.uid = userData.uid || uDoc.id;

        if (userData.createdAt?.toDate) {
          userData.createdAt = userData.createdAt.toDate().toISOString();
        } else if (userData.createdAt) {
          const d = new Date(userData.createdAt);
          userData.createdAt = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
        }

        setUserProfile(userData);
        setUser(userData);
        try {
          await AsyncStorage.setItem('biometricUserData', JSON.stringify(userData));
        } catch (e) { }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadUserProfileByPhone = async (phoneToLoad) => {
    try {
      const rawPhone = (phoneToLoad || phoneNumber || '').trim();
      if (!rawPhone) return;

      console.log('DashboardScreen: Loading user profile by phone:', rawPhone);
      const cleanDigits = rawPhone.replace(/^\+977/, '');
      const candidates = [rawPhone, `+977${cleanDigits}`, cleanDigits].filter(Boolean);

      let foundUserData = null;
      const usersRef = collection(db, 'users');

      for (const cand of candidates) {
        const q = query(usersRef, where('phoneNumber', '==', cand));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const uDoc = snap.docs[0];
          foundUserData = uDoc.data();
          foundUserData.uid = foundUserData.uid || uDoc.id;
          break;
        }
      }

      if (foundUserData) {
        if (foundUserData.createdAt?.toDate) {
          foundUserData.createdAt = foundUserData.createdAt.toDate().toISOString();
        } else if (foundUserData.createdAt) {
          const d = new Date(foundUserData.createdAt);
          foundUserData.createdAt = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
        }

        setUserProfile(foundUserData);
        setUser(foundUserData);
        setPhoneNumber(foundUserData.phoneNumber || rawPhone);
        try {
          await AsyncStorage.setItem('biometricUserData', JSON.stringify(foundUserData));
          await AsyncStorage.setItem('lastLoggedInPhone', foundUserData.phoneNumber || rawPhone);
        } catch (e) { }
        console.log('DashboardScreen: User profile loaded successfully:', foundUserData.firstName);
      } else {
        console.log('DashboardScreen: User doc not found in Firestore for phone:', rawPhone);
        // Fallback to locally cached data if available without wiping
        if (!userProfile?.firstName || userProfile.firstName === 'User') {
          try {
            const cachedStr = await AsyncStorage.getItem('biometricUserData');
            if (cachedStr) {
              const cached = JSON.parse(cachedStr);
              if (cached?.firstName) {
                setUserProfile(cached);
                setUser(cached);
              }
            }
          } catch (e) { }
        }
      }
    } catch (error) {
      console.error('DashboardScreen: Error loading user profile by phone:', error);
    }
  };

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      console.log('DashboardScreen: Biometric hardware compatible:', compatible);

      if (compatible) {
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        console.log('DashboardScreen: Biometric enrolled:', enrolled);

        // Get biometric type for better UI
        const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
        console.log('DashboardScreen: Supported biometric types:', supportedTypes);

        let type = null;
        if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          type = 'faceid';
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          type = 'fingerprint';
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
      console.error('DashboardScreen: Error checking biometric support:', error);
      setBiometricSupported(false);
      setBiometricEnrolled(false);
      setBiometricType(null);
    }
  };

  const loadBiometricSettings = async () => {
    try {
      const storedBio = await AsyncStorage.getItem('biometricEnabled');
      if (storedBio === 'true') {
        setBiometricEnabled(true);
      } else if (userProfile) {
        setBiometricEnabled(userProfile.biometricLoginEnabled || false);
      }
      if (userProfile?.biometricType) {
        setBiometricType(userProfile.biometricType);
      }
    } catch (e) {
      console.log('DashboardScreen: Error loading biometric settings:', e);
    }
  };

  const toggleBiometricLogin = async () => {
    if (!biometricSupported || !biometricEnrolled) {
      const message = biometricType === 'faceid'
        ? 'Face ID is not available on this device. Please set up Face ID in your device settings.'
        : 'Biometric authentication is not available on this device. Please set up fingerprint in your device settings.';
      Alert.alert('Not Available', message);
      return;
    }

    try {
      if (biometricEnabled) {
        // Disable biometric login
        await disableBiometricLogin();
      } else {
        // Enable biometric login
        await enableBiometricLogin();
      }
    } catch (error) {
      console.error('DashboardScreen: Error toggling biometric login:', error);
      Alert.alert('Error', 'Failed to update biometric settings');
    }
  };

  const enableBiometricLogin = async () => {
    try {
      // First, verify biometric authentication before enabling
      const promptMessage = biometricType === 'faceid'
        ? 'Look at your device to enable Face ID login'
        : 'Use your fingerprint to enable biometric login';

      let result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage,
        fallbackLabel: '',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });
      if (!result.success && result.error === 'missing_usage_description') {
        result = await LocalAuthentication.authenticateAsync({
          promptMessage: promptMessage,
          cancelLabel: 'Cancel',
          disableDeviceFallback: false,
        });
      }

      if (!result.success) {
        console.log('DashboardScreen: Biometric verification failed');
        Alert.alert('Verification Failed', 'Biometric verification failed. Please try again.');
        return;
      }

      const effectivePhone = getEffectivePhoneNumber();
      const effectiveUserId = getEffectiveUserId();

      // Find user doc in Firestore by ID, phone, or email
      let userDocRef = null;
      let existingData = {};

      if (effectiveUserId) {
        try {
          const directDoc = await getDoc(doc(db, 'users', effectiveUserId));
          if (directDoc.exists()) {
            userDocRef = doc(db, 'users', effectiveUserId);
            existingData = directDoc.data();
          }
        } catch (e) {
          console.log('Direct doc search by UID failed:', e);
        }
      }

      if (!userDocRef && effectivePhone) {
        try {
          const phoneQuery = query(collection(db, 'users'), where('phoneNumber', '==', effectivePhone));
          const snap = await getDocs(phoneQuery);
          if (!snap.empty) {
            userDocRef = doc(db, 'users', snap.docs[0].id);
            existingData = snap.docs[0].data();
          }
        } catch (e) {
          console.log('Search by phone failed:', e);
        }
      }

      if (!userDocRef && userProfile?.email) {
        try {
          const emailQuery = query(collection(db, 'users'), where('email', '==', userProfile.email));
          const snap = await getDocs(emailQuery);
          if (!snap.empty) {
            userDocRef = doc(db, 'users', snap.docs[0].id);
            existingData = snap.docs[0].data();
          }
        } catch (e) {
          console.log('Search by email failed:', e);
        }
      }

      if (userDocRef) {
        await setDoc(userDocRef, {
          ...existingData,
          biometricLoginEnabled: true,
          biometricEnabledAt: new Date(),
          biometricType: biometricType
        }, { merge: true });
      }

      // Always save to AsyncStorage for guaranteed 1-touch Face ID device login!
      if (effectivePhone) {
        await AsyncStorage.setItem('biometricUserPhone', effectivePhone);
        await AsyncStorage.setItem('lastLoggedInPhone', effectivePhone);
      }
      await AsyncStorage.setItem('biometricEnabled', 'true');
      const profileToSave = userProfile || existingData || { phoneNumber: effectivePhone };
      await AsyncStorage.setItem('biometricUserData', JSON.stringify(profileToSave));

      setBiometricEnabled(true);
      setUserProfile(prev => ({
        ...prev,
        biometricLoginEnabled: true,
      }));

      const successMessage = biometricType === 'faceid'
        ? 'Face ID login has been enabled for your account!'
        : 'Biometric login has been enabled for your account!';
      Alert.alert('Success', successMessage);
    } catch (error) {
      console.error('DashboardScreen: Error enabling biometric:', error);
      Alert.alert('Error', 'Failed to enable biometric login');
    }
  };

  const disableBiometricLogin = async () => {
    try {
      const effectivePhone = getEffectivePhoneNumber();
      const effectiveUserId = getEffectiveUserId();

      let userDocRef = null;
      if (effectiveUserId) {
        try {
          const directDoc = await getDoc(doc(db, 'users', effectiveUserId));
          if (directDoc.exists()) userDocRef = doc(db, 'users', effectiveUserId);
        } catch (e) { }
      }
      if (!userDocRef && effectivePhone) {
        try {
          const phoneQuery = query(collection(db, 'users'), where('phoneNumber', '==', effectivePhone));
          const snap = await getDocs(phoneQuery);
          if (!snap.empty) userDocRef = doc(db, 'users', snap.docs[0].id);
        } catch (e) { }
      }
      if (!userDocRef && userProfile?.email) {
        try {
          const emailQuery = query(collection(db, 'users'), where('email', '==', userProfile.email));
          const snap = await getDocs(emailQuery);
          if (!snap.empty) userDocRef = doc(db, 'users', snap.docs[0].id);
        } catch (e) { }
      }

      if (userDocRef) {
        await setDoc(userDocRef, {
          biometricLoginEnabled: false,
          biometricDisabledAt: new Date()
        }, { merge: true });
      }

      await AsyncStorage.setItem('biometricEnabled', 'false');
      await AsyncStorage.removeItem('biometricUserPhone');

      setBiometricEnabled(false);
      setUserProfile(prev => ({
        ...prev,
        biometricLoginEnabled: false,
      }));

      Alert.alert('Success', 'Biometric login has been disabled for your account');
    } catch (error) {
      console.error('DashboardScreen: Error disabling biometric:', error);
      Alert.alert('Error', 'Failed to disable biometric login');
    }
  };

  const handleUpdateEmail = async () => {
    const cleanEmail = newEmailInput.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g., name@example.com).');
      return;
    }

    if (cleanEmail === userProfile?.email?.toLowerCase()) {
      setIsEditingEmail(false);
      return;
    }

    setIsUpdatingEmail(true);
    try {
      // Check if email is already used by another account
      const emailQ = query(collection(db, 'users'), where('email', '==', cleanEmail));
      const emailSnap = await getDocs(emailQ);
      if (!emailSnap.empty) {
        Alert.alert('Email In Use', 'This email address is already associated with another account.');
        setIsUpdatingEmail(false);
        return;
      }

      const activeId = getEffectiveUserId();
      const activePhone = getEffectivePhoneNumber();

      // Find user document in Firestore
      const usersRef = collection(db, 'users');
      const userQ = activeId
        ? query(usersRef, where('uid', '==', activeId))
        : query(usersRef, where('phoneNumber', '==', activePhone));
      const userSnap = await getDocs(userQ);

      if (!userSnap.empty) {
        await updateDoc(doc(db, 'users', userSnap.docs[0].id), {
          email: cleanEmail,
          updatedAt: new Date().toISOString()
        });
      }

      // Update local profile state and stored session
      const updatedProfile = { ...userProfile, email: cleanEmail };
      setUserProfile(updatedProfile);
      try {
        await AsyncStorage.setItem('biometricUserData', JSON.stringify(updatedProfile));
      } catch (e) { }

      setIsEditingEmail(false);
      Alert.alert('Success', 'Your email address has been updated successfully!');
    } catch (err) {
      console.error('DashboardScreen: Error updating email:', err);
      Alert.alert('Error', 'Failed to update email. Please check your connection and try again.');
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const testBiometricAuthentication = async () => {
    try {
      const promptMessage = biometricType === 'faceid'
        ? 'Look at your device to test Face ID'
        : 'Use your fingerprint to test biometric authentication';

      let result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage,
        fallbackLabel: '',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });
      if (!result.success && result.error === 'missing_usage_description') {
        result = await LocalAuthentication.authenticateAsync({
          promptMessage: promptMessage,
          cancelLabel: 'Cancel',
          disableDeviceFallback: false,
        });
      }

      if (result.success) {
        Alert.alert(
          'Authentication Successful',
          biometricType === 'faceid'
            ? 'Face ID is working correctly! You can use it for login.'
            : 'Fingerprint authentication is working correctly! You can use it for login.',
          [{ text: 'OK' }]
        );
      } else {
        let errorMessage = 'Authentication failed';
        if (result.error === 'user_cancel') {
          errorMessage = 'Authentication was cancelled';
        } else if (result.error === 'system_cancel') {
          errorMessage = 'Authentication was cancelled by the system';
        } else if (result.error === 'not_available') {
          errorMessage = 'Biometric authentication is not available';
        } else if (result.error === 'not_enrolled') {
          errorMessage = 'No biometric credentials enrolled';
        } else if (result.error === 'lockout') {
          errorMessage = 'Too many failed attempts. Please try again later.';
        }

        Alert.alert('Authentication Failed', errorMessage);
      }
    } catch (error) {
      console.error('DashboardScreen: Error testing biometric authentication:', error);
      Alert.alert('Error', 'Failed to test biometric authentication');
    }
  };

  const loadExpenses = async (biometricUser = null) => {
    try {
      setLoading(true);

      let userId = biometricUser?.uid || getEffectiveUserId();
      const phone = getEffectivePhoneNumber();

      // If we don't have userId yet but have phone number, resolve it from users collection
      if (!userId && phone) {
        console.log('DashboardScreen: Resolving userId by phone:', phone);
        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', phone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            const uDoc = userSnapshot.docs[0];
            const uData = uDoc.data();
            userId = uData.uid || uDoc.id;
            if (!userProfile) {
              setUserProfile({ uid: userId, ...uData });
            }
          }
        } catch (phoneErr) {
          console.warn('DashboardScreen: Phone resolution error in loadExpenses:', phoneErr);
        }
      }

      if (!userId && auth?.currentUser?.uid) {
        userId = auth.currentUser.uid;
      }

      if (!userId) {
        console.log('DashboardScreen: No userId available for loading expenses');
        setLoading(false);
        return;
      }

      console.log('DashboardScreen: Loading transactions for userId:', userId);
      const expensesQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', userId)
      );
      const expenseSnapshot = await getDocs(expensesQuery);

      const expensesList = [];
      expenseSnapshot.forEach(doc => {
        expensesList.push({ id: doc.id, ...doc.data() });
      });

      // Sort by date on client side (newest first)
      expensesList.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

      // Calculate and set analytics data
      console.log('DashboardScreen: About to calculate analytics with', expensesList.length, 'transactions');
      const analytics = calculateAnalytics(expensesList);
      console.log('DashboardScreen: Analytics calculated:', analytics);
      setAnalyticsData(analytics);
      setSpendingByCategory(analytics.categoryBreakdown);

      // Check budget alerts
      if (budgetAlerts && analytics.budgetUtilization > 80) {
        const today = new Date().toDateString();
        const lastBudgetAlertDate = await AsyncStorage.getItem('lastBudgetAlertDate');
        if (lastBudgetAlertDate !== today) {
          await AsyncStorage.setItem('lastBudgetAlertDate', today);
          const pct = analytics.budgetUtilization.toFixed(0);
          notificationService.showNotification(
            pct >= 100 ? '🚨 Budget Exceeded!' : '⚠️ Budget Alert!',
            pct >= 100
              ? `You've exceeded your monthly budget of Rs.${monthlyBudget.toFixed(2)}!`
              : `You've used ${pct}% of your monthly budget (Rs.${monthlyBudget.toFixed(2)}).`,
            { data: { type: 'budget_alert', utilization: analytics.budgetUtilization } }
          );
          Alert.alert(
            pct >= 100 ? '🚨 Budget Exceeded!' : '⚠️ Budget Alert!',
            pct >= 100
              ? `You've exceeded your monthly budget of Rs.${monthlyBudget.toFixed(2)}!`
              : `You've used ${pct}% of your monthly budget. Consider adjusting your spending.`,
            [
              { text: 'Adjust Budget', onPress: () => setShowAnalyticsModal(true) },
              { text: 'OK' }
            ]
          );
        }
      }

      setExpenses(expensesList);
      setLoading(false);
      return expensesList;
    } catch (error) {
      console.error('Error loading expenses:', error);
      Alert.alert('Error', 'Failed to load expenses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadExpensesByPhone = async (phoneNumber) => {
    return loadExpenses();
  };

  const getBalance = () => {
    const income = expenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const expenses_total = expenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    return income - expenses_total;
  };

  const getTotalIncome = () => {
    return expenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
  };

  const getTotalExpenses = () => {
    return expenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
  };

  const addExpense = async () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      const numAmount = parseFloat(amount);
      let resolvedUserId = getEffectiveUserId();
      const phone = getEffectivePhoneNumber();

      if (!resolvedUserId && phone) {
        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', phone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            resolvedUserId = userSnapshot.docs[0].data()?.uid || userSnapshot.docs[0].id;
          }
        } catch (e) {
          console.warn('Error resolving user in addExpense:', e);
        }
      }

      if (!resolvedUserId) {
        Alert.alert('Error', 'User account not found. Please log in again.');
        setLoading(false);
        return;
      }

      const newTx = {
        userId: resolvedUserId,
        description,
        amount: numAmount,
        category,
        type: 'expense',
        date: new Date().toISOString(),
        createdAt: new Date()
      };

      const docRef = await addDoc(collection(db, 'transactions'), newTx);
      const createdTxWithId = { id: docRef.id, ...newTx };

      // Optimistically update local state immediately so balance & expenses update with zero delay
      setExpenses(prev => {
        const updated = [createdTxWithId, ...prev.filter(t => t.id !== docRef.id)];
        updated.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
        return updated;
      });

      // Show notification
      notificationService.showTransactionNotification('debit', numAmount, description);

      // Reset form
      setDescription('');
      setAmount('');
      setCategory('Food');
      setShowExpenseModal(false);

      await loadExpenses();

      // Check 2-week spending after adding expense
      await checkTwoWeekSpending();

      Alert.alert('Success', 'Expense added successfully');
    } catch (error) {
      console.error('Error adding expense:', error);
      Alert.alert('Error', 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!paymentAmount) {
      Alert.alert('Error', 'Please enter payment amount');
      return;
    }

    try {
      setPaymentProcessing(true);

      // Validate required fields based on payment method
      if (paymentMethod === 'eSewa' && !phoneNumber) {
        Alert.alert('Error', 'Please enter your phone number for eSewa payment');
        setPaymentProcessing(false);
        return;
      }

      if (paymentMethod === 'Bank' && (!bankName || !bankNumber || !accountName)) {
        Alert.alert('Error', 'Please enter bank details for bank transfer');
        setPaymentProcessing(false);
        return;
      }

      const numAmount = parseFloat(paymentAmount);
      let resolvedUserId = getEffectiveUserId();
      const phone = getEffectivePhoneNumber();

      if (!resolvedUserId && phone) {
        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', phone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            resolvedUserId = userSnapshot.docs[0].data()?.uid || userSnapshot.docs[0].id;
          }
        } catch (e) {
          console.warn('Error resolving user in handlePayment:', e);
        }
      }

      if (!resolvedUserId) {
        Alert.alert('Error', 'User account not found. Please log in again.');
        setPaymentProcessing(false);
        return;
      }

      // Create payment description based on method
      let paymentDescription = '';
      if (paymentMethod === 'eSewa') {
        paymentDescription = `Money added via eSewa - Phone: ${phoneNumber}`;
      } else if (paymentMethod === 'Bank') {
        paymentDescription = `Money added via Bank Transfer - Bank: ${bankName}, Account: ${accountName}`;
      } else {
        paymentDescription = `Money added via ${paymentMethod}`;
      }

      const newTx = {
        userId: resolvedUserId,
        description: paymentDescription,
        amount: numAmount,
        type: 'income',
        category: 'Income',
        paymentMethod: paymentMethod,
        date: new Date().toISOString(),
        phoneNumber: paymentMethod === 'eSewa' ? phoneNumber : null,
        bankName: paymentMethod === 'Bank' ? bankName : null,
        bankNumber: paymentMethod === 'Bank' ? bankNumber : null,
        accountName: paymentMethod === 'Bank' ? accountName : null,
        createdAt: new Date()
      };

      const docRef = await addDoc(collection(db, 'transactions'), newTx);
      const createdTxWithId = { id: docRef.id, ...newTx };

      // Optimistically update local state immediately
      setExpenses(prev => {
        const updated = [createdTxWithId, ...prev.filter(t => t.id !== docRef.id)];
        updated.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
        return updated;
      });

      // Show notification
      notificationService.showPaymentSuccess(numAmount, paymentMethod);

      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
        setShowPaymentModal(false);
        setPaymentAmount('');
        setPaymentNote('');
        setPhoneNumber('');
        setBankName('');
        setBankNumber('');
        setAccountName('');
        setPaymentMethod('eSewa');
      }, 2000);
      await loadExpenses();
      triggerAutoRefresh();
    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert('Error', 'Payment failed');
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Send money step navigation with real-time recipient verification
  const handleSendMoneyStep1 = async () => {
    const cleanedPhone = (recipientPhone || '').trim().replace(/\s+/g, '');
    if (!cleanedPhone || cleanedPhone.length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit phone number');
      return;
    }

    // Prevent sending money to oneself
    const myPhone = getEffectivePhoneNumber();
    const cleanMyPhone = (myPhone || '').replace('+977', '').trim();
    const cleanInputPhone = cleanedPhone.replace('+977', '').trim();

    if (cleanMyPhone && cleanInputPhone && cleanMyPhone === cleanInputPhone) {
      Alert.alert('Self Transfer Not Allowed', 'You cannot send money to your own phone number.');
      return;
    }

    setIsCheckingRecipient(true);
    try {
      // Check if recipient is registered on SmartWallet in Firestore
      // Try both raw 10-digit and international formatted formats
      const candidates = [
        cleanedPhone,
        `+977${cleanInputPhone}`,
        cleanInputPhone
      ];

      const usersRef = collection(db, 'users');
      let foundUser = null;

      for (const phoneCandidate of candidates) {
        const q = query(usersRef, where('phoneNumber', '==', phoneCandidate));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const docData = snapshot.docs[0].data();
          foundUser = {
            id: snapshot.docs[0].id,
            uid: docData.uid || snapshot.docs[0].id,
            ...docData
          };
          break;
        }
      }

      if (!foundUser) {
        Alert.alert(
          'Account Not Found',
          `The phone number ${cleanedPhone} is not registered on SmartWallet. Money can only be sent to registered SmartWallet users.`
        );
        setIsCheckingRecipient(false);
        return;
      }

      // Show first 3 chars of first name + full surname
      const rawFirstName = (foundUser.firstName || foundUser.name || '').trim();
      const rawLastName = (foundUser.lastName || '').trim();

      let formattedDisplayName = '';
      if (rawFirstName && rawLastName) {
        const maskedFirst = rawFirstName.length > 3
          ? `${rawFirstName.substring(0, 3)}***`
          : rawFirstName;
        formattedDisplayName = `${maskedFirst} ${rawLastName}`;
      } else if (rawFirstName) {
        formattedDisplayName = rawFirstName.length > 3
          ? `${rawFirstName.substring(0, 3)}***`
          : rawFirstName;
      } else {
        formattedDisplayName = 'SmartWallet User';
      }

      const receiverFullName = [foundUser.firstName, foundUser.middleName, foundUser.lastName]
        .filter(Boolean)
        .join(' ') || foundUser.name || 'SmartWallet User';

      setRecipientName(formattedDisplayName);
      setSendRecipient(formattedDisplayName);
      setRecipientUserId(foundUser.uid || foundUser.id);
      setRecipientPushToken(foundUser.pushToken || null);
      setIsCheckingRecipient(false);
      setSendStep(2);
    } catch (err) {
      console.error('Error verifying recipient phone:', err);
      Alert.alert('Verification Error', 'Unable to verify recipient at this moment. Please check your internet connection.');
      setIsCheckingRecipient(false);
    }
  };

  const handleSendMoneyStep2 = () => {
    if (!sendAmount || parseFloat(sendAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const availableBalance = getTotalIncome() - getTotalExpenses();
    if (parseFloat(sendAmount) > availableBalance) {
      Alert.alert('Insufficient Funds', `You only have Rs.${Math.max(0, availableBalance).toFixed(2)} in your wallet.`);
      return;
    }

    setSendStep(3);
  };

  const handleSendMoneyStep3 = () => {
    if (!sendPurpose) {
      Alert.alert('Error', 'Please enter purpose');
      return;
    }
    setSendStep(4);
  };

  const handleSendMoneyBack = () => {
    if (sendStep > 1) {
      setSendStep(sendStep - 1);
    }
  };

  // Dial pad functions
  const handleDialPadPress = (value) => {
    if (value === 'clear') {
      setAmountDisplay('0');
      setSendAmount('');
    } else if (value === 'delete') {
      if (amountDisplay.length > 1) {
        const newDisplay = amountDisplay.slice(0, -1);
        setAmountDisplay(newDisplay === '' ? '0' : newDisplay);
        setSendAmount(newDisplay === '' ? '' : newDisplay);
      } else {
        setAmountDisplay('0');
        setSendAmount('');
      }
    } else {
      // Add digit
      const currentValue = amountDisplay === '0' ? '' : amountDisplay;
      const newValue = currentValue + value;

      // Limit to reasonable amount (max 6 digits for NPR)
      if (newValue.length <= 6) {
        setAmountDisplay(newValue);
        setSendAmount(newValue);
      }
    }
  };

  // Save budget to AsyncStorage
  const saveBudgetToStorage = async (budget) => {
    try {
      await AsyncStorage.setItem('monthlyBudget', budget.toString());
    } catch (error) {
      console.log('Error saving budget:', error);
    }
  };

  const saveBudgetAlertsToStorage = async (enabled) => {
    try {
      await AsyncStorage.setItem('budgetAlertsEnabled', enabled.toString());
    } catch (error) {
      console.log('Error saving budget alerts setting:', error);
    }
  };

  // Load budget from AsyncStorage
  const loadBudgetFromStorage = async () => {
    try {
      const storedBudget = await AsyncStorage.getItem('monthlyBudget');
      if (storedBudget) {
        const parsed = parseFloat(storedBudget);
        if (!isNaN(parsed)) {
          setMonthlyBudget(parsed);
          setBudgetInputText(parsed.toString());
        }
      }

      const storedAlerts = await AsyncStorage.getItem('budgetAlertsEnabled');
      if (storedAlerts !== null) setBudgetAlerts(storedAlerts === 'true');
    } catch (error) {
      console.log('Error loading budget settings:', error);
    }
  };

  // Function to determine time-based greeting
  const getTimeBasedGreeting = () => {
    const now = new Date();
    const hour = now.getHours();

    if (hour >= 5 && hour < 12) {
      return t('greeting_morning');
    } else if (hour >= 12 && hour < 17) {
      return t('greeting_afternoon');
    } else if (hour >= 17 && hour < 21) {
      return t('greeting_evening');
    } else {
      return t('greeting_night');
    }
  };

  // Function to generate unique device ID
  const generateDeviceId = () => {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substr(2, 9);
    return `device_${timestamp}_${random}`;
  };

  // Function to check device synchronization
  const checkDeviceSync = async () => {
    try {
      const userId = userProfile?.uid || (auth?.currentUser?.uid);

      if (!userId) {
        console.log('DashboardScreen: No user ID available for device sync');
        return;
      }

      // Get or generate device ID
      let currentDeviceId = await AsyncStorage.getItem('deviceId');
      if (!currentDeviceId) {
        currentDeviceId = generateDeviceId();
        await AsyncStorage.setItem('deviceId', currentDeviceId);
      }
      setDeviceId(currentDeviceId);

      // Check device in Firestore
      const deviceDoc = doc(db, 'users', userId, 'devices', currentDeviceId);
      const deviceSnapshot = await getDoc(deviceDoc);

      if (!deviceSnapshot.exists()) {
        // New device detected - register it
        await setDoc(deviceDoc, {
          deviceId: currentDeviceId,
          deviceName: `${Platform.OS} Device`,
          lastActive: new Date().toISOString(),
          isFirstTime: true,
          createdAt: new Date().toISOString()
        });

        setIsFirstTimeDevice(true);

        // Show welcome message for new device
        Alert.alert(
          'New Device Detected',
          'This is a new device. All your data will be synchronized from the cloud.',
          [{ text: 'OK', onPress: () => { } }]
        );
      } else {
        // Existing device - update last active
        await updateDoc(deviceDoc, {
          lastActive: new Date().toISOString()
        });

        const deviceData = deviceSnapshot.data();
        setIsFirstTimeDevice(deviceData.isFirstTime || false);
      }

      // Load all existing data (fresh start for new device)
      await loadExpenses();
      await refreshAnalytics();

    } catch (error) {
      console.error('Error checking device sync:', error);
    }
  };

  // Function to load last alert date from storage
  const loadLastAlertDate = async () => {
    try {
      const storedDate = await AsyncStorage.getItem('lastSpendingAlertDate');
      if (storedDate) {
        setLastAlertDate(storedDate);
      }
    } catch (error) {
      console.log('Error loading alert date:', error);
    }
  };

  // Function to check 2-week spending and send alert
  const checkTwoWeekSpending = async () => {
    try {
      const twoWeeksAgo = new Date();
      twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

      const userId = getEffectiveUserId();
      if (!userId) return;

      const transactionsQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', userId)
      );

      const querySnapshot = await getDocs(transactionsQuery);
      const recentTransactions = [];

      querySnapshot.forEach(doc => {
        const data = doc.data();
        if (new Date(data.date || data.createdAt) >= twoWeeksAgo) {
          recentTransactions.push({
            id: doc.id,
            ...data
          });
        }
      });

      // Calculate total spending (expenses + send money)
      let totalSpending = 0;
      recentTransactions.forEach(transaction => {
        if (transaction.type === 'expense' ||
          (transaction.category === 'Transfer' && transaction.paymentMethod === 'Smart Wallet')) {
          totalSpending += parseFloat(transaction.amount || 0);
        }
      });

      // Check if spending exceeds 5,000 and we haven't alerted recently
      if (totalSpending > 5000) {
        const today = new Date().toDateString();

        // Check if we haven't sent alert today
        if (!lastAlertDate || lastAlertDate !== today) {
          // Send notification
          await notificationService.showSpendingAlert(totalSpending);

          // Update last alert date
          setLastAlertDate(today);

          // Store in AsyncStorage to persist
          try {
            await AsyncStorage.setItem('lastSpendingAlertDate', today);
          } catch (error) {
            console.log('Error storing alert date:', error);
          }

          // Show in-app alert
          Alert.alert(
            'Spending Alert',
            `You've spent Rs.${totalSpending.toFixed(2)} in the last 2 weeks! This exceeds your 5,000 limit.`,
            [{ text: 'OK', onPress: () => { } }]
          );
        }
      }
    } catch (error) {
      console.error('Error checking spending:', error);
    }
  };

  const resetSendMoneyModal = () => {
    setSendSuccess(false);
    setShowSendMoneyModal(false);
    setLastSentTx(null);
    setSendStep(1);
    setSendAmount('');
    setSendRecipient('');
    setSendNote('');
    setRecipientPhone('');
    setRecipientName('');
    setRecipientUserId(null);
    setRecipientPushToken(null);
    setIsCheckingRecipient(false);
    setAmountDisplay('0');
    setSendPurpose('');
    setSendRemarks('');
    setShowPurposeDropdown(false);
    setEnteredPin('');
    setPinError('');
  };

  const handleDownloadPdfReceipt = async () => {
    if (!lastSentTx) return;
    try {
      setIsDownloadingPdf(true);
      await downloadReceiptPdf(lastSentTx);
    } catch (error) {
      console.error('Error downloading receipt:', error);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Called when user clicks "Send Money" on Step 4 - transition to Step 5 (PIN Verification)
  const handleInitiateSendMoney = () => {
    const availableBalance = getTotalIncome() - getTotalExpenses();
    if (parseFloat(sendAmount) > availableBalance) {
      Alert.alert('Insufficient Funds', `You only have Rs.${Math.max(0, availableBalance).toFixed(2)} in your wallet.`);
      return;
    }

    setEnteredPin('');
    setPinError('');
    setSendStep(5);
  };

  // Check PIN and execute transaction
  const handleVerifyPinAndSend = async (pinValue) => {
    const pin = pinValue || enteredPin;
    const currentPin = transactionPin || '1234'; // Default PIN is 1234 if not customized
    if (pin.length < 4) {
      setPinError('Please enter full 4-digit PIN');
      return;
    }

    if (pin !== currentPin) {
      setPinError('Incorrect PIN. Please try again.');
      setTimeout(() => setEnteredPin(''), 400);
      return;
    }

    setEnteredPin('');
    setPinError('');
    await executeSendMoney();
  };

  // Biometric / Face scan verification alternative inside Step 5
  const handleBiometricAuthForTransfer = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          'Face ID Not Available',
          'Face ID or biometric lock is not set up on this device. Please enter your 4-digit PIN (default: 1234) to confirm.'
        );
        return;
      }

      const isFaceId = supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);

      // disableDeviceFallback: true forces iOS to show the native Face ID scanner
      // instead of immediately requesting the iPhone passcode!
      let res = await LocalAuthentication.authenticateAsync({
        promptMessage: `Verify with ${isFaceId ? 'Face ID' : 'biometrics'} to send Rs.${sendAmount}`,
        cancelLabel: 'Use PIN Instead',
        fallbackLabel: '',
        disableDeviceFallback: true,
      });
      // Expo Go compatibility: retry without strict biometric-only mode
      if (!res.success && res.error === 'missing_usage_description') {
        res = await LocalAuthentication.authenticateAsync({
          promptMessage: `Verify with Face ID to send Rs.${sendAmount}`,
          cancelLabel: 'Use PIN Instead',
          disableDeviceFallback: false,
        });
      }

      if (res.success) {
        setEnteredPin('');
        setPinError('');
        await executeSendMoney();
      } else if (res.error && res.error !== 'user_cancel' && res.error !== 'system_cancel') {
        setPinError('Face ID not recognized. Please enter PIN.');
      }
    } catch (e) {
      console.log('Biometric transfer error:', e);
      setPinError('Face ID cancelled or failed. Please enter your PIN.');
    }
  };

  // Save customized PIN
  const handleSaveNewPin = async () => {
    if (newPin.length !== 4) {
      setCreatePinError('PIN must be exactly 4 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setCreatePinError('PINs do not match');
      return;
    }

    try {
      await AsyncStorage.setItem('userTransactionPin', newPin);
      setTransactionPin(newPin);
      setShowSetPinModal(false);
      setNewPin('');
      setConfirmPin('');
      setCreatePinError('');
      Alert.alert('Success', 'Your Transaction PIN has been set successfully!');
    } catch (e) {
      console.error('Error saving PIN:', e);
      Alert.alert('Error', 'Failed to save PIN. Please try again.');
    }
  };

  const executeSendMoney = async () => {
    try {
      setSendProcessing(true);

      const availableBalance = getTotalIncome() - getTotalExpenses();
      if (parseFloat(sendAmount) > availableBalance) {
        Alert.alert('Insufficient Funds', `You only have Rs.${Math.max(0, availableBalance).toFixed(2)} in your wallet.`);
        setSendProcessing(false);
        return;
      }

      const numAmount = parseFloat(sendAmount);
      let resolvedUserId = getEffectiveUserId();
      const phone = getEffectivePhoneNumber();

      if (!resolvedUserId && phone) {
        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', phone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            resolvedUserId = userSnapshot.docs[0].data()?.uid || userSnapshot.docs[0].id;
          }
        } catch (e) {
          console.warn('Error resolving user in handleSendMoney:', e);
        }
      }

      if (!resolvedUserId) {
        Alert.alert('Error', 'User account not found. Please log in again.');
        setSendProcessing(false);
        return;
      }

      const recipientDisplay = sendRecipient || recipientPhone;
      const senderNameDisplay = userProfile?.firstName
        ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim()
        : 'SmartWallet User';
      const senderPhoneDisplay = getEffectivePhoneNumber() || '';

      const sendDescription = sendRemarks
        ? `Money sent to ${recipientDisplay} (${sendRemarks})`
        : `Money sent via Smart Wallet to ${recipientDisplay} - Phone: ${recipientPhone}`;

      // 1. Debit sender wallet (expense)
      const senderTx = {
        userId: resolvedUserId,
        description: sendDescription,
        amount: numAmount,
        type: 'expense',
        category: 'Transfer',
        paymentMethod: 'Smart Wallet',
        date: new Date().toISOString(),
        recipient: recipientDisplay,
        recipientPhone: recipientPhone,
        senderName: senderNameDisplay,
        senderPhone: senderPhoneDisplay,
        purpose: sendPurpose || 'transfer',
        remarks: sendRemarks || '',
        createdAt: new Date()
      };

      const docRef = await addDoc(collection(db, 'transactions'), senderTx);
      const createdTxWithId = { id: docRef.id, ...senderTx };

      // 2. Resolve recipient user ID
      let finalRecipientUserId = recipientUserId;
      let targetPushToken = recipientPushToken;
      if (!finalRecipientUserId && recipientPhone) {
        try {
          const cleanInputPhone = recipientPhone.trim().replace('+977', '');
          const candidates = [recipientPhone.trim(), `+977${cleanInputPhone}`, cleanInputPhone];
          const usersRef = collection(db, 'users');
          for (const cand of candidates) {
            const q = query(usersRef, where('phoneNumber', '==', cand));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const uData = snap.docs[0].data();
              finalRecipientUserId = uData.uid || snap.docs[0].id;
              if (uData.pushToken) {
                targetPushToken = uData.pushToken;
              }
              break;
            }
          }
        } catch (findErr) {
          console.warn('Could not resolve recipient user id for credit:', findErr);
        }
      }

      // 3. Credit recipient wallet (income)
      if (finalRecipientUserId) {
        try {
          const receiveDescription = sendRemarks
            ? `Received Rs.${numAmount.toFixed(2)} from ${senderNameDisplay} (${sendRemarks})`
            : `Received money via Smart Wallet from ${senderNameDisplay} (${senderPhoneDisplay})`;

          const recipientTx = {
            userId: finalRecipientUserId,
            description: receiveDescription,
            amount: numAmount,
            type: 'income',
            category: 'Transfer',
            paymentMethod: 'Smart Wallet',
            date: new Date().toISOString(),
            senderName: senderNameDisplay,
            senderPhone: senderPhoneDisplay,
            recipient: recipientDisplay,
            recipientPhone: recipientPhone,
            purpose: sendPurpose || 'transfer',
            remarks: sendRemarks || '',
            createdAt: new Date()
          };

          await addDoc(collection(db, 'transactions'), recipientTx);
          console.log('DashboardScreen: Successfully credited recipient account:', finalRecipientUserId);

          // Remote push notification to recipient's device via Expo Push API
          if (targetPushToken && typeof targetPushToken === 'string' && targetPushToken.startsWith('ExponentPushToken')) {
            try {
              await fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                  'Accept': 'application/json',
                  'Accept-Encoding': 'gzip, deflate',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  to: targetPushToken,
                  sound: 'default',
                  title: '💰 Money Received!',
                  body: `You received Rs.${numAmount.toFixed(2)} from ${senderNameDisplay}`,
                  data: { type: 'transaction', transactionType: 'credit', amount: numAmount }
                })
              });
              console.log('DashboardScreen: Push notification sent to recipient device');
            } catch (pushErr) {
              console.warn('DashboardScreen: Error sending remote push notification:', pushErr);
            }
          }
        } catch (creditErr) {
          console.error('DashboardScreen: Error crediting recipient in transactions:', creditErr);
        }
      }

      // Optimistically update local expenses state immediately:
      // This guarantees the Total Balance deducts and Total Expenses increases instantly in UI!
      setExpenses(prev => {
        const updated = [createdTxWithId, ...prev.filter(t => t.id !== docRef.id)];
        updated.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
        return updated;
      });

      // Show success notification
      notificationService.showTransactionNotification('debit', numAmount, sendDescription);

      setLastSentTx({
        txId: docRef.id || `TXN-${Date.now().toString().slice(-8)}`,
        amount: numAmount,
        recipient: recipientDisplay,
        recipientPhone: recipientPhone,
        senderName: userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim() : 'SmartWallet User',
        senderPhone: getEffectivePhoneNumber() || '',
        purpose: purposeCategories.find(cat => cat.id === sendPurpose)?.name || sendPurpose || 'Transfer',
        remarks: sendRemarks || '',
        date: new Date().toLocaleString()
      });
      setSendSuccess(true);

      await loadExpenses();

      // Check 2-week spending after transaction
      await checkTwoWeekSpending();

      // Trigger auto-refresh after task completion
      triggerAutoRefresh();

      Alert.alert('Success', `Rs.${numAmount.toFixed(2)} sent successfully to ${recipientDisplay}`);
    } catch (error) {
      console.error('Error sending money:', error);
      Alert.alert('Error', 'Failed to send money. Please try again.');
    } finally {
      setSendProcessing(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await signOut(auth);

      // Preserve biometric credentials if user enabled it in Settings
      const isBioEnabled = await AsyncStorage.getItem('biometricEnabled');
      if (isBioEnabled !== 'true') {
        try {
          await AsyncStorage.multiRemove([
            'lastLoggedInPhone',
            'biometricUserPhone',
            'biometricUserData',
            'userTransactionPin'
          ]);
        } catch (storageErr) {
          console.warn('DashboardScreen: Error clearing local auth keys during logout:', storageErr);
        }
      }

      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
      Alert.alert('Success', 'Logged out successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to logout');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your account and all data? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const email = userProfile?.email || auth?.currentUser?.email;
              if (email) {
                const result = await deleteUserByEmail(email);
                if (result.success) {
                  Alert.alert('Success', 'Account deleted successfully.');
                  navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                } else {
                  Alert.alert('Error', result.error || 'Failed to delete account.');
                }
              } else {
                Alert.alert('Error', 'Could not find user email.');
              }
            } catch (error) {
              console.error('Error deleting account:', error);
              Alert.alert('Error', 'Something went wrong while deleting account.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // Camera and Scanner functions
  const handleScanPay = async () => {
    // Use the expo-camera permission hook — request only if not already granted
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is required to scan QR codes for payments.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              }
            }
          ]
        );
        return;
      }
    }

    setShowScannerModal(true);
    setScannedData(null);
    setScannerMode('scan');
  };

  const handleBarcodeScanned = ({ type, data }) => {
    // Prevent firing twice while state updates
    if (scannedData) return;
    setScannedData(data);
    setShowScannerModal(false);

    if (!data) return;

    // Try to parse a SmartWallet QR code (smartwallet://receive?data=...)
    try {
      if (data.startsWith('smartwallet://receive?data=')) {
        const encoded = data.replace('smartwallet://receive?data=', '');
        const parsed = JSON.parse(decodeURIComponent(encoded));

        // Pre-fill Send Money with the recipient's details
        if (parsed.phoneNumber) {
          setRecipientPhone(parsed.phoneNumber.replace('+977', ''));
          setRecipientName(parsed.name || '');
          setSendStep(2); // Skip to amount entry
          setShowSendMoneyModal(true);
          return;
        }
      }
    } catch (e) {
      // Not a SmartWallet QR — fall through to generic alert
    }

    // Generic QR code — show raw data and let user decide
    Alert.alert(
      'QR Code Scanned',
      `Scanned data:\n${data}`,
      [{ text: 'OK' }]
    );
  };

  const closeScanner = () => {
    setShowScannerModal(false);
    setScannedData(null);
    setScannerMode('scan');
  };

  const generateUserQRData = () => {
    // Stable QR payload — no timestamp so the QR stays the same every time
    const payload = {
      userId: userProfile?.uid || auth?.currentUser?.uid,
      phoneNumber: userProfile?.phoneNumber,
      name: `${userProfile?.firstName} ${userProfile?.lastName}`,
      type: 'payment_request',
    };
    const qrData = `smartwallet://receive?data=${encodeURIComponent(JSON.stringify(payload))}`;
    setQrCodeData(qrData);
    return qrData;
  };

  const balance = getBalance();
  const totalExpenses = getTotalExpenses();

  const updateLanguage = async (language) => {
    try {
      // Update local state immediately
      setSelectedLanguage(language);

      // Save to AsyncStorage for persistence
      await AsyncStorage.setItem('selectedLanguage', language);

      // Update local state
      if (userProfile) {
        setUserProfile(prev => prev ? ({ ...prev, language }) : prev);
      }

      // Update in Firestore safely if available (works for phone auth and email auth)
      try {
        if (userProfile?.phoneNumber) {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', userProfile.phoneNumber)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            await updateDoc(userSnapshot.docs[0].ref, {
              language,
              updatedAt: new Date()
            });
          }
        } else if (auth?.currentUser?.email) {
          const usersQuery = query(
            collection(db, 'users'),
            where('email', '==', auth.currentUser.email)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            await updateDoc(userSnapshot.docs[0].ref, {
              language,
              updatedAt: new Date()
            });
          }
        }
      } catch (dbError) {
        console.warn('DashboardScreen: Firestore language sync failed:', dbError);
      }

      const langObj = nepaliLanguages.find(lang => lang.code === language);
      const translator = getTranslator(language);
      Alert.alert(
        translator('success') || 'Language Updated',
        `Language has been set to ${langObj?.name || 'Nepali'} (${langObj?.englishName || 'Nepali'})`,
        [{ text: translator('ok') || 'OK' }]
      );
    } catch (error) {
      console.error('Error updating language:', error);
      Alert.alert('Error', 'Failed to update language. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#667eea']}
            tintColor="#667eea"
          />
        }
      >
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>{getTimeBasedGreeting()},</Text>
              <Text style={styles.userName}>{userProfile?.firstName || 'User'}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity
                style={styles.smartyHeaderButton}
                onPress={() => setShowSmartyModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="headset" size={16} color={isDark ? '#C7D2FE' : '#4F46E5'} />
                <Text style={styles.smartyHeaderButtonText}>Ask Smarty</Text>
                <View style={styles.onlineDotHeader} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.profileButton} onPress={() => setShowProfileModal(true)}>
                <Ionicons name="person-outline" size={24} color="#667eea" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View style={styles.balanceTitleRow}>
              <Text style={styles.balanceLabel}>{t('totalBalance')}</Text>
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={toggleShowBalance}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showBalance ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={isDark ? '#A0AABF' : '#667eea'}
                />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
              <Ionicons name="refresh-outline" size={20} color="#667eea" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>
            {showBalance ? `Rs.${Math.max(0, balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Rs. ••••••'}
          </Text>
          <View style={styles.balanceStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>{t('income')}</Text>
              <Text style={styles.statValuePositive}>
                {showBalance ? `+Rs.${getTotalIncome().toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '+Rs. ••••'}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>{t('expenses')}</Text>
              <Text style={styles.statValueNegative}>
                {showBalance ? `-Rs.${totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-Rs. ••••'}
              </Text>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>{t('quickActions')}</Text>
          <View style={styles.quickActionsGrid}>
            <View style={styles.quickActionsRow}>
              <TouchableOpacity style={styles.quickActionCard} onPress={() => setShowExpenseModal(true)}>
                <View style={[styles.quickActionIcon, { backgroundColor: '#FF6B6B' }]}>
                  <Ionicons name="remove-outline" size={24} color="#fff" />
                </View>
                <Text style={styles.quickActionText}>{t('addExpense')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionCard} onPress={() => setShowPaymentModal(true)}>
                <View style={[styles.quickActionIcon, { backgroundColor: '#4ECDC4' }]}>
                  <Ionicons name="add-outline" size={24} color="#fff" />
                </View>
                <Text style={styles.quickActionText}>{t('addMoney')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionCard} onPress={() => setShowSendMoneyModal(true)}>
                <View style={[styles.quickActionIcon, { backgroundColor: '#F59E0B' }]}>
                  <Ionicons name="send-outline" size={24} color="#fff" />
                </View>
                <Text style={styles.quickActionText}>{t('sendMoney')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* RECENT TRANSACTIONS */}
        <View style={styles.transactionsSection}>
          <View style={styles.transactionsHeader}>
            <Text style={styles.sectionTitle}>{t('recentTransactions')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity onPress={() => navigation.navigate('AllTransactions', {
                biometricUser: route.params?.biometricUser,
                userId: getEffectiveUserId(),
                phoneNumber: getEffectivePhoneNumber()
              })}>
                <Text style={styles.seeAllText}>{t('seeAll')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {expenses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={48} color="#E5E7EB" />
              <Text style={styles.emptyStateText}>{t('noTransactions')}</Text>
              <Text style={styles.emptyStateSubtext}>Add your first expense to get started</Text>
            </View>
          ) : (
            <View style={styles.transactionsList}>
              {expenses.slice(0, 5).map((expense, index) => {
                const cat = categories.find(c => c.id === expense.category);
                const catColor = cat?.color || '#B8B8B8';
                const catEmoji = cat?.name?.split(' ')[0] || '📦';
                const isIncome = expense.type === 'income';
                const isLast = index === Math.min(expenses.length, 5) - 1;
                return (
                  <View
                    key={expense.id}
                    style={[
                      styles.transactionItem,
                      isLast && styles.transactionItemLast
                    ]}
                  >
                    {/* Icon */}
                    <View style={[styles.transactionIcon, { backgroundColor: catColor + '18' }]}>
                      <Text style={styles.transactionIconText}>{catEmoji}</Text>
                    </View>

                    {/* Middle — description + badge + date */}
                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionDescription} numberOfLines={1}>
                        {expense.description || 'Transaction'}
                      </Text>
                      <View style={styles.transactionMeta}>
                        <View style={[styles.categoryBadge, { backgroundColor: catColor + '18' }]}>
                          <Text style={[styles.categoryBadgeText, { color: catColor }]}>
                            {expense.category || 'Other'}
                          </Text>
                        </View>
                        <Text style={styles.transactionDate}>
                          {new Date(expense.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </Text>
                      </View>
                    </View>

                    {/* Amount */}
                    <View style={styles.transactionRight}>
                      <Text style={[
                        styles.transactionAmount,
                        isIncome ? styles.incomeAmount : styles.expenseAmount
                      ]}>
                        {isIncome ? '+' : '-'}Rs.{Math.abs(parseFloat(expense.amount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text style={[styles.transactionTypeTag, isIncome ? styles.incomeTag : styles.expenseTag]}>
                        {isIncome ? 'Income' : 'Expense'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* SPENDING OVERVIEW */}
        <View style={styles.spendingSection}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Spending Overview</Text>
            <TouchableOpacity onPress={() => setShowAnalyticsModal(true)}>
              <Text style={{ fontSize: 13, color: '#667eea', fontWeight: '600' }}>Manage Budget</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.spendingCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={styles.spendingLabel}>This Month</Text>
              <Text style={[
                styles.spendingLimit,
                {
                  fontWeight: '600',
                  color: (monthlyBudget > 0 && totalExpenses > monthlyBudget)
                    ? '#EF4444'
                    : (monthlyBudget > 0 && totalExpenses / monthlyBudget >= 0.8)
                      ? '#F59E0B'
                      : '#10B981'
                }
              ]}>
                {monthlyBudget > 0 ? `${((totalExpenses / monthlyBudget) * 100).toFixed(0)}% used` : 'No budget set'}
              </Text>
            </View>
            <Text style={styles.spendingAmount}>
              {showBalance ? `Rs.${totalExpenses.toFixed(2)}` : 'Rs. ••••••'}
            </Text>
            <View style={styles.spendingBar}>
              <View
                style={[
                  styles.spendingProgress,
                  {
                    width: `${Math.min(monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0, 100)}%`,
                    backgroundColor: (monthlyBudget > 0 && totalExpenses > monthlyBudget)
                      ? '#EF4444'
                      : (monthlyBudget > 0 && totalExpenses / monthlyBudget >= 0.8)
                        ? '#F59E0B'
                        : '#7C3AED'
                  }
                ]}
              />
            </View>
            <Text style={styles.spendingLimit}>
              Budget: Rs.{monthlyBudget.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        {/* Bottom padding so content isn't hidden behind fixed footer */}
        <View style={{ height: 110 }} />
      </ScrollView>

      {/* FOOTER ACTIONS - fixed floating transparent bar */}
      <View style={styles.footerActions}>

        {/* Analytics - Left */}
        <TouchableOpacity style={styles.footerActionButton} onPress={() => setShowAnalyticsModal(true)}>
          <View style={[styles.footerActionIcon, { backgroundColor: '#7C3AED' }]}>
            <Ionicons name="bar-chart-outline" size={20} color="#fff" />
          </View>
          <Text style={[
            styles.footerActionText,
            poppinsLoaded && { fontFamily: 'Poppins_600SemiBold' }
          ]}>Analytics</Text>
        </TouchableOpacity>

        {/* Scan & Pay - Center raised FAB */}
        <TouchableOpacity style={styles.footerScanFab} onPress={handleScanPay}>
          <View style={styles.footerScanFabIcon}>
            <Ionicons name="scan-outline" size={30} color="#fff" />
          </View>
          <Text style={[
            styles.footerActionText,
            { color: '#059669' },
            poppinsLoaded && { fontFamily: 'Poppins_700Bold' }
          ]}>{t('scanPay')}</Text>
        </TouchableOpacity>

        {/* Support - Right */}
        <TouchableOpacity style={styles.footerActionButton} onPress={() => setShowSmartyModal(true)}>
          <View style={[styles.footerActionIcon, { backgroundColor: '#4F46E5' }]}>
            <Ionicons name="headset" size={20} color="#fff" />
          </View>
          <Text style={[
            styles.footerActionText,
            poppinsLoaded && { fontFamily: 'Poppins_600SemiBold' }
          ]}>Support</Text>
        </TouchableOpacity>

      </View>

      {/* ADD EXPENSE MODAL */}
      <Modal
        visible={showExpenseModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowExpenseModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Expense</Text>
            <TouchableOpacity onPress={() => setShowExpenseModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? "#E2E8F0" : "#64748B"} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Smart Paste (iOS/Bank SMS)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: '#87cefa' }]}
                placeholder="Paste bank/wallet SMS to auto-fill..."
                placeholderTextColor="#666"
                multiline
                onChangeText={(text) => {
                  if (!text) return;
                  const amountMatch = text.match(/(?:Rs\.?|NPR|रू|Nrs\.?)\s*([0-9,.]+)/i) || text.match(/([0-9,.]+)\s*(?:Rs\.?|NPR|रू|Nrs\.?)/i);
                  if (amountMatch && amountMatch[1]) {
                    setAmount(amountMatch[1].replace(/,/g, ''));
                  }

                  const lower = text.toLowerCase();
                  if (lower.includes('coffee') || lower.includes('cafe')) setCategory('Coffee');
                  else if (lower.includes('mart') || lower.includes('store')) setCategory('Shopping');
                  else if (lower.includes('taxi') || lower.includes('ride') || lower.includes('indrive') || lower.includes('pathao')) setCategory('Transport');
                  else if (lower.includes('restaurant') || lower.includes('food') || lower.includes('burger')) setCategory('Food');
                  else if (lower.includes('parking')) setCategory('Parking');
                  else if (lower.includes('ntc') || lower.includes('ncell') || lower.includes('recharge')) setCategory('Phone');

                  // Try to find recipient/merchant name (simple heuristic)
                  setDescription('Auto-filled from SMS');
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="Enter expense description"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Amount</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      category === cat.id && styles.categoryChipSelected
                    ]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Text style={styles.categoryChipText}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={addExpense} disabled={loading}>
              <Text style={styles.submitButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* PAYMENT MODAL */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Money</Text>
            <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? "#E2E8F0" : "#64748B"} />
            </TouchableOpacity>
          </View>

          {paymentSuccess ? (
            <View style={styles.successContainer}>
              <Ionicons name="checkmark-circle" size={80} color="#10B981" />
              <Text style={styles.successTitle}>Payment Successful!</Text>
              <Text style={styles.successMessage}>Rs.{paymentAmount} added to your wallet</Text>
            </View>
          ) : (
            <ScrollView style={styles.modalContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Amount</Text>
                <TextInput
                  style={styles.input}
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  placeholder="0.00"
                  keyboardType="numeric"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Payment Method</Text>
                {paymentMethods.map((method) => (
                  <TouchableOpacity
                    key={method.id}
                    style={[
                      styles.paymentMethod,
                      paymentMethod === method.id && styles.paymentMethodSelected
                    ]}
                    onPress={() => setPaymentMethod(method.id)}
                  >
                    <Text style={styles.paymentMethodIcon}>{method.icon}</Text>
                    <Text style={styles.paymentMethodName}>{method.name}</Text>
                    {paymentMethod === method.id && (
                      <Ionicons name="checkmark" size={20} color="#667eea" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  {paymentMethod === 'eSewa' ? 'Phone Number' : paymentMethod === 'Bank' ? 'Bank Details' : 'Note (Optional)'}
                </Text>

                {paymentMethod === 'eSewa' ? (
                  <TextInput
                    style={styles.input}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    placeholder="Enter your phone number"
                    keyboardType="phone-pad"
                    placeholderTextColor="#999"
                  />
                ) : paymentMethod === 'Bank' ? (
                  <View>
                    <TextInput
                      style={[styles.input, { marginBottom: 10 }]}
                      value={bankName}
                      onChangeText={setBankName}
                      placeholder="Bank name"
                      placeholderTextColor="#999"
                    />
                    <TextInput
                      style={[styles.input, { marginBottom: 10 }]}
                      value={bankNumber}
                      onChangeText={setBankNumber}
                      placeholder="Bank account number"
                      placeholderTextColor="#999"
                    />
                    <TextInput
                      style={styles.input}
                      value={accountName}
                      onChangeText={setAccountName}
                      placeholder="Account holder name"
                      placeholderTextColor="#999"
                    />
                  </View>
                ) : (
                  <TextInput
                    style={styles.input}
                    value={paymentNote}
                    onChangeText={(text) => {
                      if (text.length <= 50) {
                        setPaymentNote(text);
                      }
                    }}
                    placeholder="Add a note"
                    placeholderTextColor="#999"
                  />
                )}
              </View>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handlePayment}
                disabled={paymentProcessing || !paymentAmount}
              >
                <Text style={styles.submitButtonText}>
                  {paymentProcessing ? 'Processing...' : `Add Rs.${paymentAmount || '0.00'}`}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* QR SCANNER MODAL */}
      <Modal
        visible={showScannerModal}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeScanner}
      >
        <View style={styles.scannerContainer}>
          {scannerMode === 'scan' ? (
            <>
              <CameraView
                style={styles.scannerCamera}
                barcodeScannerSettings={{
                  barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={scannedData ? undefined : handleBarcodeScanned}
              />

              <View style={styles.scannerOverlay}>
                <View style={styles.scannerHeader}>
                  <TouchableOpacity style={styles.scannerCloseButton} onPress={closeScanner}>
                    <Ionicons name="close" size={24} color="#fff" />
                  </TouchableOpacity>
                  <Text style={styles.scannerTitle}>Scan QR Code</Text>
                  <View style={styles.scannerPlaceholder} />
                </View>

                <View style={styles.scannerFrame}>
                  <View style={styles.scannerCorner} />
                  <View style={[styles.scannerCorner, { transform: [{ rotate: '90deg' }], right: 0, left: undefined }]} />
                  <View style={[styles.scannerCorner, { transform: [{ rotate: '180deg' }], bottom: 0, top: undefined }]} />
                  <View style={[styles.scannerCorner, { transform: [{ rotate: '270deg' }], bottom: 0, right: 0, left: undefined, top: undefined }]} />
                </View>

                <View style={styles.scannerBottomSection}>
                  <Text style={styles.scannerInstruction}>
                    Position QR code within the frame to scan
                  </Text>

                  <TouchableOpacity
                    style={styles.scannerModeButton}
                    onPress={() => {
                      generateUserQRData();
                      setScannerMode('receive');
                    }}
                  >
                    <Ionicons name="qr-code" size={20} color="#fff" />
                    <Text style={styles.scannerModeButtonText}>Show My QR Code</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.receiveContainer}>
              {/* Header */}
              <View style={styles.qrHeader}>
                <TouchableOpacity style={styles.scannerCloseButton} onPress={closeScanner}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.scannerTitle}>Receive Payment</Text>
                <View style={styles.scannerPlaceholder} />
              </View>

              <View style={styles.receiveContent}>
                {/* Avatar */}
                <View style={styles.qrAvatarCircle}>
                  <Text style={styles.qrAvatarText}>
                    {(userProfile?.firstName?.[0] || '?').toUpperCase()}{(userProfile?.lastName?.[0] || '').toUpperCase()}
                  </Text>
                </View>

                {/* Name & Phone */}
                <Text style={styles.qrUserName}>
                  {userProfile?.firstName} {userProfile?.lastName}
                </Text>
                <Text style={styles.qrUserPhone}>
                  {userProfile?.phoneNumber || 'No phone number'}
                </Text>

                {/* QR Card */}
                <View style={styles.qrCard}>
                  <QRCode
                    value={qrCodeData || `smartwallet:${userProfile?.phoneNumber || 'unknown'}`}
                    size={210}
                    color="#1a1a2e"
                    backgroundColor="#fff"
                  />
                  <View style={styles.qrCardBadge}>
                    <Ionicons name="wallet" size={12} color="#667eea" />
                    <Text style={styles.qrCardBadgeText}>Smart Wallet</Text>
                  </View>
                </View>

                <Text style={styles.qrHint}>📲 Ask them to scan this code to send you money</Text>

                {/* Switch to Scan */}
                <TouchableOpacity
                  style={styles.scannerModeButton}
                  onPress={() => setScannerMode('scan')}
                >
                  <Ionicons name="camera-outline" size={20} color="#fff" />
                  <Text style={styles.scannerModeButtonText}>Scan QR Code</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* PROFILE MODAL */}
      <Modal
        visible={showProfileModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('profile')}</Text>
            <TouchableOpacity onPress={() => setShowProfileModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? "#E2E8F0" : "#64748B"} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Profile Header */}
            <View style={styles.profileHeader}>
              <View style={styles.profileAvatar}>
                <Ionicons name="person" size={40} color="#fff" />
              </View>
              <Text style={styles.profileName}>
                {userProfile?.firstName} {userProfile?.lastName}
              </Text>
              <Text style={styles.profileEmail}>{userProfile?.email}</Text>
            </View>

            {/* Profile Information */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>{t('accountInformation')}</Text>

              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>{t('firstName')}</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.firstName || 'Not set'}</Text>
              </View>

              {userProfile?.middleName && userProfile.middleName.trim() !== '' && (
                <View style={styles.profileInfoItem}>
                  <Text style={styles.profileInfoLabel}>{t('middleName')}</Text>
                  <Text style={styles.profileInfoValue}>{userProfile.middleName}</Text>
                </View>
              )}

              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>{t('lastName')}</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.lastName || 'Not set'}</Text>
              </View>

              <View style={[styles.profileInfoItem, isEditingEmail && { flexDirection: 'column', alignItems: 'stretch' }]}>
                {!isEditingEmail ? (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={styles.profileInfoLabel}>{t('email')}</Text>
                      <TouchableOpacity
                        style={styles.editEmailPill}
                        onPress={() => {
                          setNewEmailInput(userProfile?.email || '');
                          setIsEditingEmail(true);
                        }}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="pencil" size={11} color="#667eea" style={{ marginRight: 3 }} />
                        <Text style={styles.editEmailPillText}>Update</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.profileInfoValue}>{userProfile?.email || 'Not set'}</Text>
                  </>
                ) : (
                  <View style={{ width: '100%' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={styles.profileInfoLabel}>Update Email Address</Text>
                      <TouchableOpacity onPress={() => setIsEditingEmail(false)} disabled={isUpdatingEmail}>
                        <Ionicons name="close-circle-outline" size={20} color={isDark ? '#A0AABF' : '#64748B'} />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      style={styles.editEmailTextInput}
                      value={newEmailInput}
                      onChangeText={setNewEmailInput}
                      placeholder="Enter new email address"
                      placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoFocus
                      editable={!isUpdatingEmail}
                    />
                    <View style={styles.editEmailButtonsRow}>
                      <TouchableOpacity
                        style={styles.cancelEmailButton}
                        onPress={() => setIsEditingEmail(false)}
                        disabled={isUpdatingEmail}
                      >
                        <Text style={styles.cancelEmailButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.saveEmailButton}
                        onPress={handleUpdateEmail}
                        disabled={isUpdatingEmail}
                      >
                        {isUpdatingEmail ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.saveEmailButtonText}>Save</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>

              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>{t('phoneNumber')}</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.phoneNumber || 'Not set'}</Text>
              </View>

              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>{t('memberSince')}</Text>
                <Text style={styles.profileInfoValue}>
                  {(() => {
                    console.log('DashboardScreen: Rendering Member Since - userProfile:', userProfile);
                    console.log('DashboardScreen: createdAt value:', userProfile?.createdAt);

                    if (userProfile?.createdAt) {
                      try {
                        const date = new Date(userProfile.createdAt);
                        console.log('DashboardScreen: Created date object:', date);
                        console.log('DashboardScreen: Is valid date:', !isNaN(date.getTime()));

                        if (!isNaN(date.getTime())) {
                          const formatted = date.toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          });
                          console.log('DashboardScreen: Final formatted date:', formatted);
                          return formatted;
                        } else {
                          console.log('DashboardScreen: Invalid date object, using fallback');
                          return 'Date not available';
                        }
                      } catch (error) {
                        console.error('DashboardScreen: Error formatting date:', error);
                        return 'Date not available';
                      }
                    } else {
                      console.log('DashboardScreen: No createdAt found, showing Loading...');
                      return 'Loading...';
                    }
                  })()}
                </Text>
              </View>
            </View>

            {/* Language Settings */}
            <View style={styles.langSectionCard}>
              <View style={styles.langSectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.langSectionTitle}>{t('languageSettings')}</Text>
                  <Text style={styles.langSectionSubtitle}>Choose your preferred display language</Text>
                </View>
              </View>

              {/* Attractive Dropdown Trigger Button */}
              <TouchableOpacity
                style={[styles.langDropdownTrigger, showLanguageDropdown && styles.langDropdownTriggerActive]}
                activeOpacity={0.8}
                onPress={() => setShowLanguageDropdown(!showLanguageDropdown)}
              >
                <View style={styles.langDropdownSelectedInfo}>
                  <Text style={styles.langDropdownSelectedNative}>
                    {nepaliLanguages.find(l => l.code === selectedLanguage)?.name || 'नेपाली'}
                  </Text>
                  <Text style={styles.langDropdownSelectedEnglish}>
                    ({nepaliLanguages.find(l => l.code === selectedLanguage)?.englishName || 'Nepali'})
                  </Text>
                </View>
                <View style={[styles.langDropdownArrowWrap, showLanguageDropdown && styles.langDropdownArrowWrapOpen]}>
                  <Ionicons
                    name={showLanguageDropdown ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={isDark ? '#C7D2FE' : '#4F46E5'}
                  />
                </View>
              </TouchableOpacity>

              {/* Attractive Dropdown List Menu */}
              {showLanguageDropdown && (
                <View style={styles.langDropdownMenu}>
                  <ScrollView style={{ maxHeight: 240 }} nestedScrollEnabled={true} showsVerticalScrollIndicator={true}>
                    {nepaliLanguages.map((language, idx) => {
                      const isSelected = selectedLanguage === language.code;
                      const isLast = idx === nepaliLanguages.length - 1;
                      return (
                        <TouchableOpacity
                          key={language.code}
                          style={[
                            styles.langDropdownItem,
                            isSelected && styles.langDropdownItemActive,
                            isLast && { borderBottomWidth: 0 }
                          ]}
                          activeOpacity={0.7}
                          onPress={() => {
                            setSelectedLanguage(language.code);
                            setShowLanguageDropdown(false);
                            updateLanguage(language.code);
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.langDropdownItemNative, isSelected && styles.langDropdownItemNativeActive]}>
                              {language.name}
                            </Text>
                            <Text style={[styles.langDropdownItemEnglish, isSelected && styles.langDropdownItemEnglishActive]}>
                              {language.englishName}
                            </Text>
                          </View>
                          {isSelected && (
                            <View style={styles.langDropdownCheckCircle}>
                              <Ionicons name="checkmark" size={13} color="#fff" />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Appearance & Theme Settings */}
            <View style={styles.themeSectionCard}>
              <View style={styles.themeSectionHeader}>
                <View style={styles.themeHeaderIconWrap}>
                  <Ionicons name="color-palette-outline" size={20} color="#6366F1" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.themeSectionTitle, poppinsLoaded && { fontFamily: 'Poppins_700Bold' }]}>
                    Appearance & Theme
                  </Text>
                  <Text style={[styles.themeSectionSubtitle, poppinsLoaded && { fontFamily: 'Poppins_400Regular' }]}>
                    Choose how SmartWallet looks on your device
                  </Text>
                </View>
              </View>

              {/* Theme Options Cards */}
              <View style={styles.themeButtonsRow}>
                {[
                  {
                    id: 'system',
                    title: 'System',
                    subtitle: 'Auto Match',
                    icon: 'phone-portrait-outline',
                    activeIconColor: '#6366F1',
                  },
                  {
                    id: 'light',
                    title: 'Light',
                    subtitle: 'Classic Day',
                    icon: 'sunny',
                    activeIconColor: '#F59E0B',
                  },
                  {
                    id: 'dark',
                    title: 'Dark',
                    subtitle: 'Easy on Eyes',
                    icon: 'moon',
                    activeIconColor: '#818CF8',
                  },
                ].map((opt) => {
                  const isSelected = themeMode === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.8}
                      onPress={() => updateTheme(opt.id)}
                      style={[
                        styles.themeOptionCard,
                        isSelected ? styles.themeOptionCardActive : styles.themeOptionCardInactive,
                      ]}
                    >
                      {/* Active Checkmark Pill on Top Corner */}
                      {isSelected && (
                        <View style={styles.themeActiveCheckPill}>
                          <Ionicons name="checkmark-circle" size={15} color="#6366F1" />
                        </View>
                      )}

                      {/* Icon Container */}
                      <View style={[
                        styles.themeOptionIconBox,
                        isSelected
                          ? { backgroundColor: isDarkMode ? 'rgba(99, 102, 241, 0.25)' : '#EEF2FF' }
                          : { backgroundColor: isDarkMode ? '#272730' : '#F1F5F9' }
                      ]}>
                        <Ionicons
                          name={opt.icon}
                          size={22}
                          color={isSelected ? opt.activeIconColor : (isDarkMode ? '#94A3B8' : '#64748B')}
                        />
                      </View>

                      {/* Title */}
                      <Text style={[
                        styles.themeOptionTitle,
                        poppinsLoaded && { fontFamily: 'Poppins_600SemiBold' },
                        isSelected ? (isDarkMode ? styles.themeOptionTitleActiveDark : styles.themeOptionTitleActiveLight) : styles.themeOptionTitleInactive
                      ]}>
                        {opt.title}
                      </Text>

                      {/* Subtitle */}
                      <Text style={[
                        styles.themeOptionSubtitle,
                        poppinsLoaded && { fontFamily: 'Poppins_500Medium' },
                        isSelected ? styles.themeOptionSubtitleActive : styles.themeOptionSubtitleInactive
                      ]}>
                        {opt.subtitle}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Dynamic Status / Info Bar */}
              <View style={styles.themeStatusBanner}>
                <Ionicons
                  name={themeMode === 'system' ? 'hardware-chip-outline' : themeMode === 'dark' ? 'moon-outline' : 'sunny-outline'}
                  size={16}
                  color={isDarkMode ? '#A5B4FC' : '#4F46E5'}
                />
                <Text style={[styles.themeStatusText, poppinsLoaded && { fontFamily: 'Poppins_500Medium' }]}>
                  {themeMode === 'system'
                    ? `System Mode: Currently using ${isDarkMode ? 'Dark' : 'Light'} appearance to match your phone settings.`
                    : themeMode === 'dark'
                      ? 'Dark Mode: Deep dark sleek appearance active across all screens.'
                      : 'Light Mode: Crisp, bright daylight appearance active.'}
                </Text>
              </View>
            </View>

            {/* Biometric Settings */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>{t('biometricAccess')}</Text>

              {!biometricSupported ? (
                <View style={styles.biometricUnavailableRow}>
                  <Ionicons name="finger-print-outline" size={22} color="#bbb" />
                  <Text style={styles.biometricUnavailableText}>
                    Biometric login is not supported on this device
                  </Text>
                </View>
              ) : !biometricEnrolled ? (
                <View style={styles.biometricUnavailableRow}>
                  <Ionicons name="warning-outline" size={22} color="#F59E0B" />
                  <Text style={[styles.biometricUnavailableText, { color: '#F59E0B' }]}>
                    No Face ID / fingerprint enrolled. Please set it up in your device Settings.
                  </Text>
                </View>
              ) : (
                <View style={styles.biometricContainer}>
                  {/* Biometric Type Info */}
                  <View style={styles.biometricTypeInfo}>
                    <View style={styles.biometricTypeBadge}>
                      <Ionicons
                        name={biometricType === 'faceid' ? "face-id" : "finger-print"}
                        size={20}
                        color="#667eea"
                      />
                      <Text style={styles.biometricTypeBadgeText}>
                        {biometricType === 'faceid' ? 'Face ID' : 'Fingerprint'}
                      </Text>
                    </View>
                    <Text style={styles.biometricTypeDescription}>
                      {biometricType === 'faceid'
                        ? 'Use your face to securely sign in to Smart Wallet'
                        : 'Use your fingerprint to securely sign in to Smart Wallet'}
                    </Text>
                  </View>

                  {/* Biometric Toggle */}
                  <View style={styles.biometricRow}>
                    <View style={styles.biometricRowLeft}>
                      <Ionicons
                        name={biometricEnabled ? "checkmark-circle" : "ellipse-outline"}
                        size={26}
                        color={biometricEnabled ? '#4ADE80' : '#999'}
                      />
                      <View style={{ marginLeft: 12 }}>
                        <Text style={styles.biometricRowTitle}>
                          {biometricEnabled
                            ? (biometricType === 'faceid' ? 'Face ID Login Enabled' : 'Biometric Login Enabled')
                            : (biometricType === 'faceid' ? 'Face ID Login Disabled' : 'Biometric Login Disabled')}
                        </Text>
                        <Text style={styles.biometricRowSubtitle}>
                          {biometricEnabled
                            ? (biometricType === 'faceid' ? 'Tap to disable Face ID login' : 'Tap to disable fingerprint login')
                            : (biometricType === 'faceid' ? 'Tap to enable Face ID login' : 'Tap to enable fingerprint login')}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.biometricSwitchTrack,
                        biometricEnabled && styles.biometricSwitchTrackOn
                      ]}
                      onPress={toggleBiometricLogin}
                      activeOpacity={0.8}
                    >
                      <View style={[
                        styles.biometricSwitchThumb,
                        biometricEnabled && styles.biometricSwitchThumbOn
                      ]} />
                    </TouchableOpacity>
                  </View>

                  {/* Test Biometric Button */}
                  {biometricEnabled && (
                    <TouchableOpacity
                      style={styles.testBiometricButton}
                      onPress={testBiometricAuthentication}
                    >
                      <Ionicons name="flash" size={18} color="#667eea" />
                      <Text style={styles.testBiometricButtonText}>Test {biometricType === 'faceid' ? 'Face ID' : 'Fingerprint'}</Text>
                    </TouchableOpacity>
                  )}

                  {/* Biometric Status Info */}
                  {userProfile?.biometricEnabledAt && (
                    <View style={styles.biometricStatusInfo}>
                      <Ionicons name="information-circle" size={16} color="#666" />
                      <Text style={styles.biometricStatusText}>
                        Enabled on {new Date(userProfile.biometricEnabledAt).toLocaleDateString()}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Transaction PIN Security Section */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>Transaction Security</Text>

              {/* Main PIN Row Header Card */}
              <TouchableOpacity
                style={[
                  styles.pinProfileRow,
                  showSetPinModal && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 }
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  setShowSetPinModal(!showSetPinModal);
                  setNewPin('');
                  setConfirmPin('');
                  setCreatePinError('');
                }}
              >
                <View style={styles.pinProfileRowLeft}>
                  <View style={styles.pinProfileIconBadge}>
                    <Ionicons name="key" size={20} color="#4F46E5" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={styles.pinProfileRowTitle}>Transaction PIN</Text>
                      {transactionPin ? (
                        <View style={styles.pinActiveBadge}>
                          <Text style={styles.pinActiveBadgeText}>Active</Text>
                        </View>
                      ) : (
                        <View style={[styles.pinActiveBadge, { backgroundColor: isDark ? '#3730A3' : '#EEF2FF' }]}>
                          <Text style={[styles.pinActiveBadgeText, { color: isDark ? '#C7D2FE' : '#4F46E5' }]}>Default (1234)</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.pinProfileRowSubtitle}>
                      {transactionPin ? 'Custom 4-digit PIN is enabled for transfers' : 'Default PIN (1234) is currently in use'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.pinExpandChevronWrap, showSetPinModal && styles.pinExpandChevronWrapOpen]}>
                  <Ionicons
                    name={showSetPinModal ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={isDark ? '#C7D2FE' : '#4F46E5'}
                  />
                </View>
              </TouchableOpacity>

              {/* Expandable Set / Change PIN Card */}
              {showSetPinModal && (
                <View style={styles.pinInlineFormCard}>
                  <Text style={styles.pinInlineFormTitle}>
                    {transactionPin ? 'Change Your 4-Digit PIN' : 'Create Your 4-Digit PIN'}
                  </Text>
                  <Text style={styles.pinInlineFormSubtitle}>
                    This PIN will be required every time you send money.
                  </Text>

                  {/* Input 1: New PIN */}
                  <View style={{ marginBottom: 12 }}>
                    <Text style={styles.setPinInputLabel}>New 4-digit PIN</Text>
                    <TextInput
                      style={styles.setPinTextInput}
                      value={newPin}
                      onChangeText={(t) => {
                        setCreatePinError('');
                        setNewPin(t.replace(/[^0-9]/g, '').slice(0, 4));
                      }}
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      placeholder="••••"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  {/* Input 2: Confirm PIN */}
                  <View style={{ marginBottom: 14 }}>
                    <Text style={styles.setPinInputLabel}>Confirm PIN</Text>
                    <TextInput
                      style={styles.setPinTextInput}
                      value={confirmPin}
                      onChangeText={(t) => {
                        setCreatePinError('');
                        setConfirmPin(t.replace(/[^0-9]/g, '').slice(0, 4));
                      }}
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      placeholder="••••"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  {createPinError ? (
                    <Text style={styles.pinErrorMessage}>{createPinError}</Text>
                  ) : null}

                  {/* Action buttons */}
                  <View style={styles.setPinActionsRow}>
                    <TouchableOpacity
                      style={styles.setPinCancelBtn}
                      activeOpacity={0.7}
                      onPress={() => {
                        setShowSetPinModal(false);
                        setNewPin('');
                        setConfirmPin('');
                        setCreatePinError('');
                      }}
                    >
                      <Text style={styles.setPinCancelBtnText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.setPinSaveBtn}
                      activeOpacity={0.8}
                      onPress={handleSaveNewPin}
                    >
                      <Text style={styles.setPinSaveBtnText}>Save PIN</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Account Stats */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>{t('accountStatistics')}</Text>

              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{expenses.length}</Text>
                  <Text style={styles.statLabel}>{t('transactions')}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{categories.length}</Text>
                  <Text style={styles.statLabel}>{t('categories')}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{paymentMethods.length}</Text>
                  <Text style={styles.statLabel}>{t('paymentMethods')}</Text>
                </View>
              </View>
            </View>

            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Text style={styles.logoutButtonText}>{t('logout')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* ANALYTICS MODAL */}
      <Modal
        visible={showAnalyticsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAnalyticsModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Financial Analytics</Text>
              <TouchableOpacity onPress={() => setShowAnalyticsModal(false)}>
                <Ionicons name="close" size={24} color={isDark ? "#E2E8F0" : "#64748B"} />
              </TouchableOpacity>
            </View>

            <ScrollView
              ref={analyticsScrollRef}
              style={styles.modalContent}
              contentContainerStyle={{ paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={true}
            >
            {analyticsData ? (
              <>
                {/* Summary Cards */}
                <View style={styles.analyticsSummary}>
                  <View style={styles.analyticsCard}>
                    <Text style={styles.analyticsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Total Income</Text>
                    <Text
                      style={[styles.analyticsValue, styles.analyticsValuePositive]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      Rs.{analyticsData.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <View style={styles.analyticsCard}>
                    <Text style={styles.analyticsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Total Expenses</Text>
                    <Text
                      style={[styles.analyticsValue, styles.analyticsValueNegative]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      Rs.{analyticsData.totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <View style={styles.analyticsCard}>
                    <Text style={styles.analyticsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Net Balance</Text>
                    <Text
                      style={[
                        styles.analyticsValue,
                        analyticsData.netBalance >= 0 ? styles.analyticsValuePositive : styles.analyticsValueNegative
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      Rs.{analyticsData.netBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>

                {/* Budget Utilization */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>Budget Utilization</Text>
                  <View style={styles.budgetContainer}>
                    <View style={styles.budgetBar}>
                      <View
                        style={[
                          styles.budgetFill,
                          {
                            width: `${Math.min(monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0, 100)}%`,
                            backgroundColor: (monthlyBudget > 0 && totalExpenses > monthlyBudget) ? '#EF4444' :
                              (monthlyBudget > 0 && (totalExpenses / monthlyBudget) > 0.8) ? '#F59E0B' : '#10B981'
                          }
                        ]}
                      />
                    </View>
                    <Text style={styles.budgetText}>
                      {monthlyBudget > 0 ? `${((totalExpenses / monthlyBudget) * 100).toFixed(1)}%` : '0%'} of Rs.{monthlyBudget.toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Top Categories */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>Top Spending Categories</Text>

                  {analyticsData.topCategories.length > 0 ? (
                    <>
                      <PieChart
                        data={analyticsData.topCategories.map((cat, index) => {
                          const colors = ['#667eea', '#764ba2', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6'];
                          return {
                            name: categories.find(c => c.id === cat.category)?.name || cat.category,
                            population: cat.amount,
                            color: colors[index % colors.length],
                            legendFontColor: isDark ? "#E2E8F0" : "#7F7F7F",
                            legendFontSize: 12
                          };
                        })}
                        width={Dimensions.get('window').width - 80}
                        height={200}
                        chartConfig={{
                          backgroundColor: colors.card,
                          backgroundGradientFrom: colors.card,
                          backgroundGradientTo: colors.card,
                          color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
                          labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(15, 23, 42, ${opacity})`,
                        }}
                        accessor={"population"}
                        backgroundColor={"transparent"}
                        paddingLeft={"15"}
                        center={[10, 0]}
                        absolute
                      />
                      {analyticsData.topCategories.map((category, index) => (
                        <View key={category.category} style={styles.categoryItem}>
                          <View style={styles.categoryInfo}>
                            <Text style={styles.categoryName}>
                              {categories.find(c => c.id === category.category)?.name || category.category}
                            </Text>
                            <Text style={styles.categoryCount}>{category.count} transactions</Text>
                          </View>
                          <View style={styles.categoryAmount}>
                            <Text style={styles.categoryValue}>Rs.{category.amount.toFixed(2)}</Text>
                            <Text style={styles.categoryPercentage}>{category.percentage.toFixed(1)}%</Text>
                          </View>
                        </View>
                      ))}
                    </>
                  ) : (
                    <Text style={styles.noDataText}>No spending data available</Text>
                  )}
                </View>

                {/* Spending Trend Chart */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>7-Day Spending Trend</Text>
                  {analyticsData.last7DaysData && analyticsData.last7DaysData.datasets[0].data.some(val => val > 0) ? (
                    <LineChart
                      data={analyticsData.last7DaysData}
                      width={Dimensions.get('window').width - 80}
                      height={220}
                      chartConfig={{
                        backgroundColor: colors.card,
                        backgroundGradientFrom: colors.card,
                        backgroundGradientTo: colors.card,
                        decimalPlaces: 0,
                        color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
                        labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(15, 23, 42, ${opacity})`,
                        style: {
                          borderRadius: 16
                        },
                        propsForDots: {
                          r: "6",
                          strokeWidth: "2",
                          stroke: "#6366F1"
                        }
                      }}
                      bezier
                      style={{
                        marginVertical: 8,
                        borderRadius: 16
                      }}
                    />
                  ) : (
                    <Text style={styles.noDataText}>Not enough data for trend chart</Text>
                  )}
                </View>

                {/* Recent Expenses */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>Recent Expenses</Text>
                  {expenses && expenses.filter(exp => exp.type === 'expense').length > 0 ? (
                    expenses
                      .filter(exp => exp.type === 'expense')
                      .slice(0, 5)
                      .map((expense) => (
                        <View key={expense.id} style={styles.expenseItem}>
                          <View style={styles.expenseInfo}>
                            <Text style={styles.expenseDescription}>{expense.description}</Text>
                            <Text style={styles.expenseDate}>
                              {new Date(expense.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </Text>
                          </View>
                          <View style={styles.expenseAmount}>
                            <Text style={styles.expenseValue}>-Rs.{expense.amount.toFixed(2)}</Text>
                            <Text style={styles.expenseCategory}>
                              {categories.find(c => c.id === expense.category)?.name || expense.category}
                            </Text>
                          </View>
                        </View>
                      ))
                  ) : (
                    <Text style={styles.noDataText}>No expenses recorded yet</Text>
                  )}
                </View>

                {/* Spending Insights */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>Spending Insights</Text>
                  <View style={styles.insightItem}>
                    <Text style={styles.insightLabel}>Average Daily Spending</Text>
                    <Text style={styles.insightValue}>Rs.{analyticsData.averageDailySpending.toFixed(2)}</Text>
                  </View>
                  <View style={styles.insightItem}>
                    <Text style={styles.insightLabel}>Total Transactions</Text>
                    <Text style={styles.insightValue}>{analyticsData.transactionCount}</Text>
                  </View>
                  <View style={styles.insightItem}>
                    <Text style={styles.insightLabel}>Spending Trend</Text>
                    <Text style={[
                      styles.insightValue,
                      analyticsData.spendingTrend === 'increasing' ? styles.trendIncreasing : styles.trendStable
                    ]}>
                      {analyticsData.spendingTrend === 'increasing' ? '📈 Increasing' : '📊 Stable'}
                    </Text>
                  </View>
                </View>

                {/* Budget Settings */}
                <View style={styles.analyticsSection}>
                  <Text style={styles.analyticsSectionTitle}>Budget Settings</Text>
                  <View style={styles.budgetSettings}>
                    <Text style={styles.budgetLabel}>Monthly Budget (Rs.)</Text>
                    <TextInput
                      style={styles.budgetInput}
                      value={budgetInputText}
                      onFocus={() => {
                        setTimeout(() => {
                          analyticsScrollRef.current?.scrollToEnd({ animated: true });
                        }, 150);
                      }}
                      onChangeText={(text) => {
                        setBudgetInputText(text);
                        const clean = text.replace(/[^0-9.]/g, '');
                        const newBudget = parseFloat(clean) || 0;
                        setMonthlyBudget(newBudget);
                        saveBudgetToStorage(newBudget);
                      }}
                      keyboardType="numeric"
                      placeholder="Enter monthly budget"
                    />
                    <TouchableOpacity
                      style={styles.budgetAlertToggle}
                      onPress={() => {
                        const next = !budgetAlerts;
                        setBudgetAlerts(next);
                        saveBudgetAlertsToStorage(next);
                      }}
                    >
                      <Ionicons
                        name={budgetAlerts ? 'notifications' : 'notifications-off'}
                        size={20}
                        color={budgetAlerts ? '#10B981' : '#6B7280'}
                      />
                      <Text style={styles.budgetAlertText}>
                        {budgetAlerts ? 'Notifications Enabled' : 'Notifications Disabled'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.noAnalytics}>
                <Ionicons name="bar-chart-outline" size={48} color="#E5E7EB" />
                <Text style={styles.noAnalyticsText}>No analytics data available</Text>
                <Text style={styles.noAnalyticsSubtext}>Start adding transactions to see your financial insights</Text>
              </View>
            )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* SEND MONEY MODAL */}
      <Modal
        visible={showSendMoneyModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSendMoneyModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Send Money</Text>
            <TouchableOpacity onPress={resetSendMoneyModal}>
              <Ionicons name="close" size={24} color={isDark ? "#E2E8F0" : "#64748B"} />
            </TouchableOpacity>
          </View>

          {sendSuccess ? (
            <View style={styles.successContainer}>
              <View style={styles.successIconBadge}>
                <Ionicons name="checkmark-circle" size={72} color="#10B981" />
              </View>
              <Text style={styles.successTitle}>Payment Successful!</Text>
              <Text style={styles.successMessage}>
                Rs.{parseFloat(sendAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sent successfully to {sendRecipient || recipientPhone}
              </Text>

              {/* Receipt Summary Card */}
              <View style={styles.receiptSummaryCard}>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Transaction ID</Text>
                  <Text style={styles.receiptValueMono}>{lastSentTx?.txId?.slice(0, 16) || 'Completed'}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Recipient Phone</Text>
                  <Text style={styles.receiptValue}>{recipientPhone || 'N/A'}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Purpose</Text>
                  <Text style={styles.receiptValue}>
                    {purposeCategories.find(cat => cat.id === sendPurpose)?.name || 'Transfer'}
                  </Text>
                </View>
                {sendRemarks ? (
                  <View style={[styles.receiptRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.receiptLabel}>Remarks</Text>
                    <Text style={styles.receiptValue}>{sendRemarks}</Text>
                  </View>
                ) : null}
              </View>

              {/* Action Buttons: Download PDF & Done */}
              <View style={styles.successActionsContainer}>
                <TouchableOpacity
                  style={styles.downloadPdfButton}
                  activeOpacity={0.8}
                  onPress={handleDownloadPdfReceipt}
                  disabled={isDownloadingPdf}
                >
                  {isDownloadingPdf ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="document-text-outline" size={20} color="#fff" />
                      <Text style={styles.downloadPdfButtonText}>Download Receipt (PDF)</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.doneSuccessButton}
                  activeOpacity={0.8}
                  onPress={resetSendMoneyModal}
                >
                  <Text style={styles.doneSuccessButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView style={styles.modalContent}>
              {/* Step 1: Phone Number */}
              {sendStep === 1 && (
                <View style={styles.sendStepContainer}>
                  <View style={styles.stepIndicator}>
                    <View style={[styles.stepDot, styles.stepActive]} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                  </View>
                  <Text style={styles.stepTitle}>Enter Phone Number</Text>
                  <Text style={styles.stepSubtitle}>Send money via Smart Wallet</Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Recipient Phone Number</Text>
                    <TextInput
                      style={styles.input}
                      value={recipientPhone}
                      onChangeText={setRecipientPhone}
                      placeholder="Enter 10-digit phone number"
                      keyboardType="phone-pad"
                      maxLength={10}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.sendButton}
                    onPress={handleSendMoneyStep1}
                    disabled={isCheckingRecipient}
                  >
                    {isCheckingRecipient ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.sendButtonText}>Proceed</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Step 2: Amount */}
              {sendStep === 2 && (
                <View style={styles.sendStepContainer}>
                  <View style={styles.stepIndicator}>
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepActive]} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                  </View>
                  <Text style={styles.stepTitle}>Enter Amount</Text>
                  <Text style={styles.stepSubtitle}>
                    {recipientName ? `Sending to ${recipientName} (${recipientPhone})` : 'How much to send?'}
                  </Text>

                  <View style={styles.amountDisplayContainer}>
                    <Text style={styles.currencySymbol}>Rs.</Text>
                    <Text style={styles.amountDisplay}>{amountDisplay}</Text>
                  </View>

                  {/* Dial Pad */}
                  <View style={styles.dialPadContainer}>
                    <View style={styles.dialPadRow}>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('1')}>
                        <Text style={styles.dialButtonText}>1</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('2')}>
                        <Text style={styles.dialButtonText}>2</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('3')}>
                        <Text style={styles.dialButtonText}>3</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.dialPadRow}>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('4')}>
                        <Text style={styles.dialButtonText}>4</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('5')}>
                        <Text style={styles.dialButtonText}>5</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('6')}>
                        <Text style={styles.dialButtonText}>6</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.dialPadRow}>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('7')}>
                        <Text style={styles.dialButtonText}>7</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('8')}>
                        <Text style={styles.dialButtonText}>8</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('9')}>
                        <Text style={styles.dialButtonText}>9</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.dialPadRow}>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('clear')}>
                        <Text style={styles.dialButtonText}>C</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('0')}>
                        <Text style={styles.dialButtonText}>0</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.dialButton} onPress={() => handleDialPadPress('delete')}>
                        <Ionicons name="backspace" size={20} color="#667eea" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.sendButtonContainer}>
                    <TouchableOpacity
                      style={styles.sendButtonSecondary}
                      onPress={handleSendMoneyBack}
                    >
                      <Text style={styles.sendButtonTextSecondary}>Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.sendButton}
                      onPress={handleSendMoneyStep2}
                    >
                      <Text style={styles.sendButtonText}>Continue</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Step 3: Purpose */}
              {sendStep === 3 && (
                <View style={styles.sendStepContainer}>
                  <View style={styles.stepIndicator}>
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepActive]} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                  </View>
                  <Text style={styles.stepTitle}>Enter Purpose</Text>
                  <Text style={styles.stepSubtitle}>What's this payment for?</Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Purpose</Text>
                    <TouchableOpacity
                      style={styles.purposeDropdown}
                      onPress={() => setShowPurposeDropdown(!showPurposeDropdown)}
                    >
                      <Text style={styles.purposeDropdownText}>
                        {purposeCategories.find(cat => cat.id === sendPurpose)?.name || 'Select purpose'}
                      </Text>
                      <Ionicons
                        name={showPurposeDropdown ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color="#667eea"
                      />
                    </TouchableOpacity>

                    {showPurposeDropdown && (
                      <View style={styles.purposeDropdownList}>
                        <ScrollView
                          style={styles.purposeDropdownScroll}
                          showsVerticalScrollIndicator={true}
                          nestedScrollEnabled={true}
                        >
                          {purposeCategories.map((category) => (
                            <TouchableOpacity
                              key={category.id}
                              style={[
                                styles.purposeDropdownItem,
                                sendPurpose === category.id && styles.purposeDropdownItemSelected
                              ]}
                              onPress={() => {
                                setSendPurpose(category.id);
                                setShowPurposeDropdown(false);
                              }}
                            >
                              <Text style={styles.purposeDropdownItemText}>
                                {category.emoji} {category.name}
                              </Text>
                              {sendPurpose === category.id && (
                                <Ionicons
                                  name="checkmark"
                                  size={18}
                                  color="#667eea"
                                  style={{ marginLeft: 8 }}
                                />
                              )}
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Remarks (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={sendRemarks}
                      onChangeText={setSendRemarks}
                      placeholder="Add any additional remarks"
                      maxLength={50}
                    />
                  </View>

                  <View style={styles.sendButtonContainer}>
                    <TouchableOpacity
                      style={styles.sendButtonSecondary}
                      onPress={handleSendMoneyBack}
                    >
                      <Text style={styles.sendButtonTextSecondary}>Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.sendButton}
                      onPress={handleSendMoneyStep3}
                    >
                      <Text style={styles.sendButtonText}>Continue</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Step 4: Confirm */}
              {sendStep === 4 && (
                <View style={styles.sendStepContainer}>
                  <View style={styles.stepIndicator}>
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepActive]} />
                    <View style={styles.stepLine} />
                    <View style={styles.stepDot} />
                  </View>
                  <Text style={styles.stepTitle}>Confirm Transfer</Text>
                  <Text style={styles.stepSubtitle}>Review details before sending</Text>

                  <View style={styles.confirmCard}>
                    <View style={styles.confirmRow}>
                      <Text style={styles.confirmLabel}>Recipient</Text>
                      <Text style={styles.confirmValue}>{sendRecipient}</Text>
                    </View>
                    <View style={styles.confirmRow}>
                      <Text style={styles.confirmLabel}>Phone</Text>
                      <Text style={styles.confirmValue}>{recipientPhone}</Text>
                    </View>
                    <View style={styles.confirmRow}>
                      <Text style={styles.confirmLabel}>Amount</Text>
                      <Text style={styles.confirmValueAmount}>Rs.{sendAmount}</Text>
                    </View>
                    <View style={styles.confirmRow}>
                      <Text style={styles.confirmLabel}>Purpose</Text>
                      <Text style={styles.confirmValue}>
                        {purposeCategories.find(cat => cat.id === sendPurpose)?.name || 'N/A'}
                      </Text>
                    </View>
                    {sendRemarks && (
                      <View style={[styles.confirmRow, styles.confirmRowLast]}>
                        <Text style={styles.confirmLabel}>Remarks</Text>
                        <Text style={styles.confirmValue}>{sendRemarks}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.sendButtonContainer}>
                    <TouchableOpacity
                      style={styles.sendButtonSecondary}
                      onPress={handleSendMoneyBack}
                    >
                      <Text style={styles.sendButtonTextSecondary}>Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.sendButton}
                      onPress={handleInitiateSendMoney}
                      disabled={sendProcessing}
                    >
                      {sendProcessing ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.sendButtonText}>Send Money</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Step 5: Verify Transaction PIN */}
              {sendStep === 5 && (
                <View style={styles.sendStepContainer}>
                  <View style={styles.stepIndicator}>
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepCompleted]} />
                    <View style={[styles.stepLine, styles.stepLineCompleted]} />
                    <View style={[styles.stepDot, styles.stepActive]} />
                  </View>

                  <View style={styles.pinStepWrapper}>
                    {/* Security Icon & Header */}
                    <View style={styles.pinHeaderArea}>
                      <View style={styles.pinGlowShield}>
                        <Ionicons name="shield-checkmark" size={32} color="#6366F1" />
                      </View>
                      <Text style={styles.pinSecurityTitle}>Enter Security PIN</Text>
                      <Text style={styles.pinSecuritySubtitle}>
                        Authenticate to authorize this transaction
                      </Text>
                    </View>

                    {/* Attractive Transfer Summary Card */}
                    <View style={styles.pinSecurityCard}>
                      <View style={styles.pinSecurityIconWrap}>
                        <Ionicons name="send" size={17} color="#6366F1" />
                      </View>
                      <View style={{ flex: 1, paddingHorizontal: 6 }}>
                        <Text style={styles.pinSecuritySubtext}>Recipient</Text>
                        <Text style={styles.pinSecurityRecipient} numberOfLines={1}>
                          {sendRecipient || recipientPhone}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.pinSecuritySubtext}>Amount</Text>
                        <Text style={styles.pinSecurityAmount}>Rs.{sendAmount}</Text>
                      </View>
                    </View>

                    {/* Modern 4 PIN Input Digit Boxes */}
                    <View style={styles.pinBoxesContainer}>
                      {[0, 1, 2, 3].map((index) => {
                        const isFilled = enteredPin.length > index;
                        const isCurrent = enteredPin.length === index;
                        return (
                          <View
                            key={index}
                            style={[
                              styles.pinBox,
                              isCurrent && styles.pinBoxActive,
                              isFilled && styles.pinBoxFilled,
                              pinError ? styles.pinBoxError : null
                            ]}
                          >
                            {isFilled ? (
                              <View style={[styles.pinFilledBullet, pinError ? styles.pinFilledBulletError : null]} />
                            ) : isCurrent ? (
                              <View style={styles.pinActiveCursor} />
                            ) : (
                              <View style={styles.pinEmptyDot} />
                            )}
                          </View>
                        );
                      })}
                    </View>

                    {/* Hint / Error Feedback */}
                    <View style={styles.pinMessageRow}>
                      {pinError ? (
                        <>
                          <Ionicons name="alert-circle" size={16} color="#EF4444" />
                          <Text style={styles.pinErrorMessage}>{pinError}</Text>
                        </>
                      ) : (
                        <Text style={styles.pinDefaultHint}>
                          {transactionPin ? 'Enter your 4-digit security PIN' : 'Default PIN is 1234 • Customize in Profile'}
                        </Text>
                      )}
                    </View>

                    {/* Custom Phone Dial Pad with Face Scan */}
                    <View style={styles.pinDialPad}>
                      {[
                        ['1', '2', '3'],
                        ['4', '5', '6'],
                        ['7', '8', '9'],
                        ['biometric', '0', 'delete']
                      ].map((row, rIdx) => (
                        <View key={rIdx} style={styles.pinDialPadRow}>
                          {row.map((btn) => {
                            if (btn === 'biometric') {
                              return (
                                <TouchableOpacity
                                  key="facescan"
                                  style={styles.pinFaceScanKey}
                                  onPress={handleBiometricAuthForTransfer}
                                  disabled={sendProcessing}
                                  activeOpacity={0.7}
                                >
                                  <View style={styles.pinFaceScanIconInner}>
                                    <MaterialCommunityIcons
                                      name="face-recognition"
                                      size={25}
                                      color={isDark ? '#A5B4FC' : '#4F46E5'}
                                    />
                                    <Text style={styles.pinFaceScanText}>Face ID</Text>
                                  </View>
                                </TouchableOpacity>
                              );
                            }

                            if (btn === 'delete') {
                              return (
                                <TouchableOpacity
                                  key="delete"
                                  style={styles.pinDeleteKey}
                                  disabled={sendProcessing}
                                  activeOpacity={0.7}
                                  onPress={() => {
                                    setPinError('');
                                    setEnteredPin((prev) => prev.slice(0, -1));
                                  }}
                                >
                                  <Ionicons name="backspace-outline" size={24} color={colors.text} />
                                </TouchableOpacity>
                              );
                            }

                            return (
                              <TouchableOpacity
                                key={btn}
                                style={styles.pinKey}
                                activeOpacity={0.65}
                                disabled={sendProcessing}
                                onPress={() => {
                                  setPinError('');
                                  if (enteredPin.length < 4) {
                                    const updated = enteredPin + btn;
                                    setEnteredPin(updated);
                                    if (updated.length === 4) {
                                      handleVerifyPinAndSend(updated);
                                    }
                                  }
                                }}
                              >
                                <Text style={styles.pinKeyText}>{btn}</Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ))}
                    </View>

                    {/* Back / Navigation button */}
                    <View style={styles.sendButtonContainer}>
                      <TouchableOpacity
                        style={styles.sendButtonSecondary}
                        onPress={handleSendMoneyBack}
                        disabled={sendProcessing}
                      >
                        <Text style={styles.sendButtonTextSecondary}>Back</Text>
                      </TouchableOpacity>
                      {sendProcessing ? (
                        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                          <ActivityIndicator size="small" color="#4F46E5" />
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* SMARTY AI CHAT SUPPORT MODAL */}
      <SmartyChatModal
        visible={showSmartyModal}
        onClose={() => setShowSmartyModal(false)}
        userProfile={userProfile}
        balance={balance}
        expenses={expenses}
        monthlyBudget={monthlyBudget}
        biometricType={biometricType}
        biometricEnabled={biometricEnabled}
        selectedLanguage={selectedLanguage}
        onOpenSendMoney={() => setShowSendMoneyModal(true)}
        onOpenAddExpense={() => setShowExpenseModal(true)}
        onOpenAddMoney={() => setShowPaymentModal(true)}
        onOpenScanner={() => {
          setScannerMode('scan');
          setShowScannerModal(true);
        }}
        onOpenReceiveQR={() => {
          setScannerMode('receive');
          setShowScannerModal(true);
        }}
        onViewAnalytics={() => setShowAnalyticsModal(true)}
        onViewAllTransactions={() => navigation.navigate('AllTransactions')}
      />
    </View>
  );
};

const getStyles = (colors, isDark) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background, // Light purple tint
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header Styles
  header: {
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
    borderLeftWidth: 3,
    borderLeftColor: '#667eea',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 14,
    color: isDark ? '#A0AABF' : '#667eea', // Header subtext
    fontFamily: 'System',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    fontFamily: 'System',
    marginTop: 4,
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF', // Light purple
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#667eea',
  },

  // Balance Card
  balanceCard: {
    backgroundColor: colors.card,
    margin: 20,
    padding: 25,
    borderRadius: 20,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 8,
    borderTopWidth: 4,
    borderTopColor: '#667eea',
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  balanceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeButton: {
    marginLeft: 8,
    padding: 6,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(102,126,234,0.08)',
  },
  balanceLabel: {
    fontSize: 16,
    color: isDark ? '#A0AABF' : '#64748B', // Label text
    fontFamily: 'System',
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF', // Light purple
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.text,
    fontFamily: 'System',
    marginBottom: 20,
  },
  balanceStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: isDark ? '#A0AABF' : '#64748B', // Stat label
    fontFamily: 'System',
    marginBottom: 4,
  },
  statValuePositive: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
    fontFamily: 'System',
  },
  statValueNegative: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    fontFamily: 'System',
  },

  // Quick Actions
  quickActionsSection: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: isDark ? '#F8FAFC' : '#1F2937',
    fontFamily: 'System',
    marginBottom: 15,
  },
  quickActionsGrid: {
    flexDirection: 'column',
    gap: 15,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 90,
  },
  quickActionCardPlaceholder: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: isDark ? '#F1F5F9' : '#1F2937',
    fontFamily: 'System',
    textAlign: 'center',
    marginTop: 2,
  },

  // Transactions
  transactionsSection: {
    backgroundColor: colors.card,
    marginHorizontal: 20,
    marginBottom: 25,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#667eea',
  },
  transactionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  seeAllText: {
    fontSize: 14,
    color: isDark ? '#818CF8' : '#4F46E5',
    fontWeight: '600',
    fontFamily: 'System',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: isDark ? '#F8FAFC' : '#1F2937',
    fontFamily: 'System',
    marginTop: 10,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: 'System',
    marginTop: 4,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  transactionItemLast: {
    borderBottomWidth: 0,
  },
  transactionIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  transactionIconText: {
    fontSize: 20,
  },
  transactionDetails: {
    flex: 1,
    gap: 4,
  },
  transactionDescription: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryBadge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  transactionRight: {
    alignItems: 'flex-end',
    gap: 4,
    flexShrink: 0,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  incomeAmount: {
    color: '#10B981',
  },
  expenseAmount: {
    color: '#EF4444',
  },
  transactionTypeTag: {
    fontSize: 10,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    letterSpacing: 0.3,
  },
  incomeTag: {
    backgroundColor: '#D1FAE5',
    color: '#059669',
  },
  expenseTag: {
    backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2',
    color: '#DC2626',
  },

  // Spending Overview
  spendingSection: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  spendingCard: {
    backgroundColor: colors.card,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  spendingLabel: {
    fontSize: 14,
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
    fontFamily: 'System',
    marginBottom: 8,
  },
  spendingAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    fontFamily: 'System',
    marginBottom: 15,
  },
  spendingBar: {
    height: 8,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF', // Light purple
    borderRadius: 4,
    marginBottom: 8,
  },
  spendingProgress: {
    height: '100%',
    backgroundColor: '#667eea',
    borderRadius: 4,
  },
  spendingLimit: {
    fontSize: 12,
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
    fontFamily: 'System',
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background, // Light purple tint
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border, // Light purple
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border, // Light purple
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF', // Light purple
    marginRight: 10,
  },
  categoryChipSelected: {
    backgroundColor: '#667eea',
  },
  categoryChipText: {
    fontSize: 14,
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.background, // Light purple
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border, // Light purple
  },
  paymentMethodSelected: {
    borderColor: '#667eea',
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF', // Light purple
  },
  paymentMethodIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  paymentMethodName: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  submitButton: {
    backgroundColor: '#667eea',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
    marginTop: 20,
  },
  successMessage: {
    fontSize: 16,
    color: isDark ? '#A78BFA' : '#8B5CF6', // Purple accent
    marginTop: 8,
  },

  // QR Scanner Styles
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scannerCamera: {
    flex: 1,
  },
  scannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 100,
  },
  scannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
  },
  scannerCloseButton: {
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
  },
  scannerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  scannerPlaceholder: {
    width: 40,
  },
  scannerFrame: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  scannerCorner: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 30,
    height: 30,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#10B981',
  },
  scannerInstruction: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  scannerBottomSection: {
    alignItems: 'center',
    paddingBottom: 50,
  },
  scannerModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#667eea',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
  },
  scannerModeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Receive Mode Styles
  receiveContainer: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  receiveContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingBottom: 30,
    gap: 14,
  },
  qrAvatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
    marginBottom: 4,
  },
  qrAvatarText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 1,
  },
  qrUserName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  qrUserPhone: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '500',
    letterSpacing: 0.5,
    marginTop: -6,
  },
  qrCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 20,
    marginVertical: 6,
  },
  qrCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  qrCardBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    letterSpacing: 0.3,
  },
  qrHint: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    fontWeight: '400',
    letterSpacing: 0.2,
    maxWidth: 260,
  },

  // Profile Modal Styles
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: isDark ? '#A78BFA' : '#8B5CF6',
  },
  profileSection: {
    paddingVertical: 20,
  },
  profileSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    marginBottom: 15,
  },
  profileInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileInfoLabel: {
    fontSize: 14,
    color: isDark ? '#A78BFA' : '#8B5CF6',
    fontWeight: '600',
  },
  profileInfoValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  editEmailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: isDark ? 'rgba(102,126,234,0.2)' : '#EEF2FF',
  },
  editEmailPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#667eea',
  },
  editEmailTextInput: {
    borderWidth: 1,
    borderColor: isDark ? '#374151' : '#E2E8F0',
    backgroundColor: isDark ? '#1F2937' : '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    marginBottom: 10,
  },
  editEmailButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelEmailButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: isDark ? '#374151' : '#E2E8F0',
  },
  cancelEmailButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: isDark ? '#E5E7EB' : '#475569',
  },
  saveEmailButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#667eea',
    minWidth: 70,
    alignItems: 'center',
  },
  saveEmailButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    marginBottom: 5,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 40,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  // Biometric Settings Styles
  biometricUnavailableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  biometricUnavailableText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  biometricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  biometricRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  biometricRowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  biometricRowSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  biometricSwitchTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CBD5E1',
    justifyContent: 'center',
    paddingHorizontal: 3,
    marginLeft: 12,
  },
  biometricSwitchTrackOn: {
    backgroundColor: '#667eea',
  },
  biometricSwitchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
    alignSelf: 'flex-start',
  },
  biometricSwitchThumbOn: {
    alignSelf: 'flex-end',
  },
  biometricContainer: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  biometricTypeInfo: {
    marginBottom: 16,
    alignItems: 'center',
  },
  biometricTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? '#3730A3' : '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8,
  },
  biometricTypeBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    marginLeft: 6,
  },
  biometricTypeDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  testBiometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? '#3730A3' : '#EEF2FF',
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#667eea',
  },
  testBiometricButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    marginLeft: 8,
  },
  biometricStatusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  biometricStatusText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 6,
  },

  // Language Selector Styles
  languageSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  languageOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  languageOptionSelected: {
    borderColor: '#667eea',
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF',
  },
  languageOptionText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  languageOptionTextSelected: {
    color: isDark ? '#A78BFA' : '#8B5CF6',
    fontWeight: '600',
  },

  // Language Settings Attractive Dropdown
  langSectionCard: {
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.25 : 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  langSectionHeader: {
    marginBottom: 12,
  },
  langSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  langSectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  langDropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: isDark ? '#334155' : '#E2E8F0',
  },
  langDropdownTriggerActive: {
    borderColor: isDark ? '#818CF8' : '#6366F1',
    backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
  },
  langDropdownSelectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langDropdownSelectedNative: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  langDropdownSelectedEnglish: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  langDropdownArrowWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: isDark ? '#312E81' : '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  langDropdownArrowWrapOpen: {
    backgroundColor: isDark ? '#4338CA' : '#C7D2FE',
  },
  langDropdownMenu: {
    marginTop: 10,
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.35 : 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  langDropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#1E293B' : '#F1F5F9',
  },
  langDropdownItemActive: {
    backgroundColor: isDark ? '#1E1B4B' : '#F5F3FF',
  },
  langDropdownItemNative: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.text,
  },
  langDropdownItemNativeActive: {
    color: isDark ? '#C7D2FE' : '#4F46E5',
    fontWeight: '800',
  },
  langDropdownItemEnglish: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  langDropdownItemEnglishActive: {
    color: isDark ? '#A5B4FC' : '#6366F1',
    fontWeight: '600',
  },
  langDropdownCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Analytics Styles
  analyticsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  analyticsCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  analyticsLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
    textAlign: 'center',
  },
  analyticsValue: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  analyticsValuePositive: {
    color: '#10B981',
  },
  analyticsValueNegative: {
    color: '#EF4444',
  },
  analyticsSection: {
    marginBottom: 24,
  },
  analyticsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  budgetContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  budgetBar: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    marginBottom: 8,
  },
  budgetFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  categoryAmount: {
    alignItems: 'flex-end',
  },
  categoryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  categoryPercentage: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  insightItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  insightLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  insightValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  trendIncreasing: {
    color: '#10B981',
  },
  trendStable: {
    color: colors.textSecondary,
  },
  budgetSettings: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  budgetLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  budgetInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  budgetAlertToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  budgetAlertText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 8,
  },
  noAnalytics: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  noAnalyticsText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 16,
    textAlign: 'center',
  },
  noAnalyticsSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  noDataText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Send Money Styles
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  successIconBadge: {
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#10B981',
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  successMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
    lineHeight: 22,
  },
  receiptSummaryCard: {
    width: '100%',
    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#334155' : '#EEF2F6',
  },
  receiptLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  receiptValue: {
    fontSize: 13.5,
    color: colors.text,
    fontWeight: '700',
  },
  receiptValueMono: {
    fontSize: 12.5,
    color: isDark ? '#818CF8' : '#4F46E5',
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  successActionsContainer: {
    width: '100%',
    gap: 12,
  },
  downloadPdfButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#4F46E5',
    paddingVertical: 15,
    borderRadius: 14,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.4 : 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  downloadPdfButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  doneSuccessButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? '#334155' : '#E2E8F0',
  },
  doneSuccessButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  sendButton: {
    backgroundColor: '#F59E0B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
    minWidth: 100,
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Modern PIN Security & Verification Styles
  pinStepWrapper: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 4,
  },
  pinHeaderArea: {
    alignItems: 'center',
    marginBottom: 16,
  },
  pinGlowShield: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: isDark ? 'rgba(99, 102, 241, 0.4)' : '#C7D2FE',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.45 : 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  pinSecurityTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 4,
  },
  pinSecuritySubtitle: {
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  pinSecurityCard: {
    width: '100%',
    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  pinSecurityIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: isDark ? '#312E81' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinSecuritySubtext: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  pinSecurityRecipient: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 1,
  },
  pinSecurityAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: isDark ? '#A5B4FC' : '#4F46E5',
    marginTop: 1,
  },
  pinBoxesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    marginBottom: 10,
  },
  pinBox: {
    width: 54,
    height: 56,
    borderRadius: 16,
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderWidth: 1.8,
    borderColor: isDark ? '#334155' : '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pinBoxActive: {
    borderColor: '#6366F1',
    backgroundColor: isDark ? '#1E1B4B' : '#F5F3FF',
    shadowColor: '#6366F1',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  pinBoxFilled: {
    borderColor: isDark ? '#6366F1' : '#4F46E5',
    backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
  },
  pinBoxError: {
    borderColor: '#EF4444',
    backgroundColor: isDark ? '#450A0A' : '#FEF2F2',
  },
  pinFilledBullet: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: isDark ? '#A5B4FC' : '#4F46E5',
  },
  pinFilledBulletError: {
    backgroundColor: '#EF4444',
  },
  pinEmptyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: isDark ? '#475569' : '#CBD5E1',
  },
  pinActiveCursor: {
    width: 3,
    height: 20,
    borderRadius: 1.5,
    backgroundColor: '#6366F1',
  },
  pinMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 14,
    minHeight: 22,
    paddingHorizontal: 8,
  },
  pinErrorMessage: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EF4444',
    textAlign: 'center',
  },
  pinDefaultHint: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  pinDialPad: {
    width: '100%',
    gap: 10,
    marginTop: 2,
    marginBottom: 16,
  },
  pinDialPadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  pinKey: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.25 : 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pinKeyText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  pinFaceScanKey: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.4,
    borderColor: isDark ? '#4338CA' : '#C7D2FE',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.35 : 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  pinFaceScanIconInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinFaceScanText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: isDark ? '#C7D2FE' : '#4F46E5',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  pinDeleteKey: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: isDark ? '#334155' : '#E2E8F0',
  },
  pinModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pinModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: isDark ? 0.4 : 0.15,
    shadowRadius: 18,
    elevation: 8,
  },
  pinIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: isDark ? '#312E81' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: isDark ? '#4F46E5' : '#C7D2FE',
  },
  pinModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  pinModalSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  pinDotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: isDark ? '#475569' : '#CBD5E1',
    backgroundColor: 'transparent',
  },
  pinDotFilled: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  pinDotError: {
    borderColor: '#EF4444',
    backgroundColor: '#EF4444',
  },
  pinKeySpecial: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinKeyPlaceholder: {
    flex: 1,
    height: 52,
  },
  pinCancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: 2,
  },
  pinCancelButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  setPinInputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  setPinTextInput: {
    backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 8,
    textAlign: 'center',
  },
  setPinActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 10,
  },
  setPinCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: isDark ? '#334155' : '#E2E8F0',
    alignItems: 'center',
  },
  setPinCancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  setPinSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
  },
  setPinSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pinActiveBadge: {
    backgroundColor: '#064E3B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pinActiveBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#34D399',
  },
  pinExpandChevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: isDark ? '#312E81' : '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinExpandChevronWrapOpen: {
    backgroundColor: isDark ? '#4338CA' : '#C7D2FE',
  },
  pinInlineFormCard: {
    backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: isDark ? '#334155' : '#E2E8F0',
  },
  pinInlineFormTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  pinInlineFormSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  pinProfileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  pinProfileRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  pinProfileIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: isDark ? '#312E81' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinProfileRowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  pinProfileRowSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  paymentMethodContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  paymentMethodOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  paymentMethodSelected: {
    backgroundColor: '#F59E0B',
    borderColor: '#F59E0B',
  },
  paymentMethodText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  paymentMethodTextSelected: {
    color: '#fff',
  },

  // Footer Actions — fixed floating transparent blur bar
  footerActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 16,
    backgroundColor: 'transparent',
    borderTopWidth: 0,
  },
  footerScanFab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  footerScanFabIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.50,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  footerActionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 4,
  },
  footerActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.20,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  footerActionText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  smartyHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? '#312E81' : '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: isDark ? '#4F46E5' : '#C7D2FE',
    gap: 6,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.4 : 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  smartyHeaderButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: isDark ? '#C7D2FE' : '#4F46E5',
  },
  onlineDotHeader: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },

  // Multi-step Send Money Styles
  sendStepContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },
  stepActive: {
    backgroundColor: '#F59E0B',
  },
  stepCompleted: {
    backgroundColor: '#10B981',
  },
  stepLine: {
    width: 30,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 4,
  },
  stepLineCompleted: {
    backgroundColor: '#10B981',
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
  },
  sendButtonRow: {
    flexDirection: 'row',
    marginTop: 20,
  },
  sendButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
    gap: 12,
  },
  sendButtonSecondary: {
    backgroundColor: colors.background,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
    minWidth: 100,
  },
  sendButtonTextSecondary: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  confirmCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  confirmRowLast: {
    borderBottomWidth: 0,
  },
  confirmLabel: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  confirmValue: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
  },
  confirmValueAmount: {
    fontSize: 18,
    color: '#F59E0B',
    fontWeight: 'bold',
  },

  // Dial Pad Styles
  amountDisplayContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline',
    marginBottom: 30,
    paddingVertical: 20,
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: 'bold',
    color: isDark ? '#A78BFA' : '#8B5CF6',
    marginRight: 8,
  },
  amountDisplay: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.text,
    minWidth: 150,
    textAlign: 'center',
  },
  dialPadContainer: {
    marginBottom: 30,
  },
  dialPadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  dialButton: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dialButtonText: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
  },

  // Purpose Dropdown Styles
  purposeDropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: '#667eea',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  purposeDropdownText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  purposeDropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#667eea',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
    maxHeight: 250,
    marginTop: 8,
  },
  purposeDropdownScroll: {
    maxHeight: 250,
  },
  purposeDropdownItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  purposeDropdownItemSelected: {
    backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF',
    borderBottomColor: '#667eea',
  },
  purposeDropdownItemText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Expense Items Styles
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  expenseDate: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  expenseAmountCol: {
    alignItems: 'flex-end',
  },
  expenseValue: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Appearance & Theme Mode Styles
  themeSectionCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    marginVertical: 14,
    borderWidth: 1.2,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    shadowColor: isDark ? '#000' : '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.3 : 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  themeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  themeHeaderIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  themeSectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  themeButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  themeOptionCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.8,
    position: 'relative',
  },
  themeOptionCardActive: {
    borderColor: '#6366F1',
    backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.4 : 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  themeOptionCardInactive: {
    borderColor: isDark ? '#272733' : '#E2E8F0',
    backgroundColor: isDark ? '#181820' : '#F8FAFC',
  },
  themeActiveCheckPill: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  themeOptionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  themeOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
    textAlign: 'center',
  },
  themeOptionTitleActiveDark: {
    color: '#FFFFFF',
  },
  themeOptionTitleActiveLight: {
    color: '#4F46E5',
  },
  themeOptionTitleInactive: {
    color: colors.text,
  },
  themeOptionSubtitle: {
    fontSize: 10,
    textAlign: 'center',
  },
  themeOptionSubtitleActive: {
    color: isDark ? '#A5B4FC' : '#6366F1',
    fontWeight: '600',
  },
  themeOptionSubtitleInactive: {
    color: colors.textSecondary,
  },
  themeStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#F5F3FF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#E0E7FF',
  },
  themeStatusText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: isDark ? '#C7D2FE' : '#4338CA',
  },


});

export default DashboardScreen;
