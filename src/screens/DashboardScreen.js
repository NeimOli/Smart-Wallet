import { Ionicons } from '@expo/vector-icons';
import { CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebase/config';
import notificationService from '../utils/notifications';

const DashboardScreen = ({ navigation, route }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('eSewa');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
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
  const [showQRModal, setShowQRModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [qrCodeData, setQrCodeData] = useState('');
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isBiometricLogin, setIsBiometricLogin] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [cameraPermission, setCameraPermission] = useState(null);
  const [scannedData, setScannedData] = useState(null);
  const [scannerMode, setScannerMode] = useState('scan'); // 'scan' or 'receive'
  
  // Analytics states
  const [spendingByCategory, setSpendingByCategory] = useState({});
  const [monthlyBudget, setMonthlyBudget] = useState(1000);
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  
  // Language states
  const [selectedLanguage, setSelectedLanguage] = useState('nepali');
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  
  // Nepali languages data
  const nepaliLanguages = [
    { code: 'nepali', name: 'नेपाली', englishName: 'Nepali' },
    { code: 'nepali_newari', name: 'नेपाली (नयाउ)', englishName: 'Nepali (Newari)' },
    { code: 'maithili', name: 'मैथिली', englishName: 'Maithili' },
    { code: 'bhojpuri', name: 'भोजपुरी', englishName: 'Bhojpuri' },
    { code: 'tamang', name: 'तामाङ', englishName: 'Tamang' },
    { 'code': 'sherpa', name: 'शेर्पा', englishName: 'Sherpa' },
    { code: 'magar', name: 'मगरार', englishName: 'Magar' },
    { code: 'awadhi', name: 'अवधी', englishName: 'Awadhi' },
    { code: 'limbu', name: 'लिम्बु', englishName: 'Limbu' },
    { code: 'rajbanshi', name: 'राजबंशी', englishName: 'Rajbanshi' },
    { code: 'english', name: 'English', englishName: 'English' }
  ];
  
  // Calculate spending analytics
  const calculateAnalytics = () => {
    if (!expenses || expenses.length === 0) {
      return {
        totalSpent: 0,
        totalIncome: 0,
        netBalance: 0,
        categoryBreakdown: {},
        topCategories: [],
        spendingTrend: 'stable',
        budgetUtilization: 0,
        averageDailySpending: 0,
        transactionCount: 0
      };
    }

    // Calculate totals by category
    const categoryTotals = {};
    let totalSpent = 0;
    let totalIncome = 0;
    let transactionCount = 0;

    expenses.forEach(expense => {
      const amount = parseFloat(expense.amount) || 0;
      const category = expense.category || 'Other';
      
      if (!categoryTotals[category]) {
        categoryTotals[category] = { spent: 0, count: 0, income: 0 };
      }
      
      if (expense.type === 'expense') {
        categoryTotals[category].spent += amount;
        categoryTotals[category].count++;
        totalSpent += amount;
      } else if (expense.type === 'income') {
        categoryTotals[category].income += amount;
        categoryTotals[category].count++;
        totalIncome += amount;
      }
      
      transactionCount++;
    });

    // Calculate budget utilization
    const budgetUtilization = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0;

    // Calculate average daily spending (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= thirtyDaysAgo && expense.type === 'expense';
    });
    
    const averageDailySpending = recentExpenses.length > 0 
      ? recentExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0) / 30 
      : 0;

    // Get top spending categories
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

    // Determine spending trend
    const spendingTrend = transactionCount > 1 ? 'increasing' : 'stable';

    return {
      totalSpent,
      totalIncome,
      netBalance: totalIncome - totalSpent,
      categoryBreakdown: categoryTotals,
      topCategories,
      spendingTrend,
      budgetUtilization,
      averageDailySpending,
      transactionCount
    };
  };

  const categories = [
    { id: 'Food', name: '🍔 Food', color: '#FF6B6B' },
    { id: 'Transport', name: '🚗 Transport', color: '#4ECDC4' },
    { id: 'Shopping', name: '🛍️ Shopping', color: '#45B7D1' },
    { id: 'Entertainment', name: '🎬 Entertainment', color: '#96CEB4' },
    { id: 'Bills', name: '📄 Bills', color: '#FFEAA7' },
    { id: 'Health', name: '🏥 Health', color: '#DDA0DD' },
    { id: 'Other', name: '📦 Other', color: '#B8B8B8' }
  ];

  const paymentMethods = [
    { id: 'eSewa', name: 'eSewa', icon: '💳', color: '#6366F1' },
    { id: 'Bank', name: 'Bank Transfer', icon: '🏦', color: '#F59E0B' }
  ];

  useEffect(() => {
    // Check if this is a biometric login
    if (route.params?.biometricUser) {
      console.log('DashboardScreen: Biometric login detected', route.params.biometricUser);
      setIsBiometricLogin(true);
      setUser(route.params.biometricUser);
      
      // Load user profile using biometric user data
      loadUserProfile(route.params.biometricUser);
      loadExpenses(route.params.biometricUser);
    } else {
      // Regular Firebase login
      loadUserProfile();
      loadExpenses();
    }
  }, []);

  const loadUserProfile = async (biometricUser = null) => {
    try {
      // Use biometric user data if available, otherwise use Firebase auth
      const userEmail = biometricUser?.email || auth.currentUser?.email;
      const userId = biometricUser?.uid || auth.currentUser?.uid;
      
      if (!userEmail) {
        console.error('DashboardScreen: No user email available for profile loading');
        // Create a default profile if no email is available
        const defaultProfile = {
          firstName: biometricUser?.displayName?.split(' ')[0] || 'User',
          lastName: biometricUser?.displayName?.split(' ')[1] || '',
          email: biometricUser?.email || 'user@example.com',
          phoneNumber: biometricUser?.phoneNumber || '',
          createdAt: new Date().toISOString(),
          uid: userId || 'default-uid'
        };
        setUserProfile(defaultProfile);
        setUser(biometricUser || auth.currentUser);
        return;
      }
      
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', userEmail)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        const userData = userSnapshot.docs[0].data();
        const userDoc = userSnapshot.docs[0];
        
        console.log('DashboardScreen: Raw user data:', userData);
        console.log('DashboardScreen: Document metadata:', userDoc.metadata);
        
        // Add createdAt from the document metadata if not in the data
        if (!userData.createdAt) {
          if (userDoc.metadata.creationTime) {
            // Firebase metadata.creationTime is a string, convert it properly
            const metadataDate = new Date(userDoc.metadata.creationTime);
            if (!isNaN(metadataDate.getTime())) {
              userData.createdAt = metadataDate.toISOString();
              console.log('DashboardScreen: Using metadata creationTime (converted):', userData.createdAt);
            } else {
              // Fallback to current date if metadata is invalid
              userData.createdAt = new Date().toISOString();
              console.log('DashboardScreen: Invalid metadata date, using current date:', userData.createdAt);
            }
          } else {
            // Fallback to current date if no creation time available
            userData.createdAt = new Date().toISOString();
            console.log('DashboardScreen: No metadata creationTime, using current date:', userData.createdAt);
          }
        } else {
          console.log('DashboardScreen: Using existing createdAt:', userData.createdAt);
          // Ensure existing createdAt is a valid ISO string
          const existingDate = new Date(userData.createdAt);
          if (isNaN(existingDate.getTime())) {
            userData.createdAt = new Date().toISOString();
            console.log('DashboardScreen: Invalid existing date, using current date:', userData.createdAt);
          }
        }
        
        setUserProfile(userData);
        setUser(biometricUser || auth.currentUser);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      console.log('DashboardScreen: Biometric hardware compatible:', compatible);
      
      if (compatible) {
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        console.log('DashboardScreen: Biometric enrolled:', enrolled);
        setBiometricSupported(true);
        setBiometricEnrolled(enrolled);
      } else {
        setBiometricSupported(false);
        setBiometricEnrolled(false);
      }
    } catch (error) {
      console.error('DashboardScreen: Error checking biometric support:', error);
      setBiometricSupported(false);
      setBiometricEnrolled(false);
    }
  };

  const loadBiometricSettings = async () => {
    if (userProfile) {
      setBiometricEnabled(userProfile.biometricLoginEnabled || false);
    }
  };

  const toggleBiometricLogin = async () => {
    if (!biometricSupported || !biometricEnrolled) {
      Alert.alert('Not Available', 'Biometric authentication is not available on this device');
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
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Enable biometric login for Smart Wallet',
      fallbackLabel: 'Cancel',
      cancelLabel: 'Cancel',
    });

    if (result.success) {
      // Update Firestore with biometric enabled
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', userProfile.email)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        const userDoc = userSnapshot.docs[0];
        await setDoc(doc(db, 'users', userDoc.id), {
          ...userDoc.data(),
          biometricLoginEnabled: true,
          biometricEnabledAt: new Date()
        }, { merge: true });
        
        setBiometricEnabled(true);
        setUserProfile({
          ...userProfile,
          biometricLoginEnabled: true,
          biometricEnabledAt: new Date()
        });
        
        Alert.alert('Success', 'Biometric login has been enabled for your account');
      }
    }
  };

  const disableBiometricLogin = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Disable biometric login for Smart Wallet',
      fallbackLabel: 'Cancel',
      cancelLabel: 'Cancel',
    });

    if (result.success) {
      // Update Firestore with biometric disabled
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', userProfile.email)
      );
      const userSnapshot = await getDocs(usersQuery);
      
      if (!userSnapshot.empty) {
        const userDoc = userSnapshot.docs[0];
        await setDoc(doc(db, 'users', userDoc.id), {
          ...userDoc.data(),
          biometricLoginEnabled: false,
          biometricDisabledAt: new Date()
        }, { merge: true });
        
        setBiometricEnabled(false);
        setUserProfile({
          ...userProfile,
          biometricLoginEnabled: false,
          biometricDisabledAt: new Date()
        });
        
        Alert.alert('Success', 'Biometric login has been disabled for your account');
      }
    }
  };

  const loadExpenses = async (biometricUser = null) => {
    try {
      setLoading(true);
      
      // Use biometric user data if available, otherwise use Firebase auth
      const userEmail = biometricUser?.email || auth.currentUser?.email;
      const userId = biometricUser?.uid || auth.currentUser?.uid;
      
      if (!userEmail) {
        console.error('DashboardScreen: No user email available for profile loading');
        return;
      }
      
      // Temporary workaround: Get all transactions and filter client-side
      // This avoids the need for a composite index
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
      expensesList.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      // Calculate and set analytics data
      const analytics = calculateAnalytics();
      setAnalyticsData(analytics);
      setSpendingByCategory(analytics.categoryBreakdown);
      
      // Check budget alerts
      if (analytics.budgetUtilization > 80) {
        if (budgetAlerts) {
          Alert.alert(
            'Budget Alert',
            `You've used ${analytics.budgetUtilization.toFixed(0)}% of your monthly budget!`,
            [
              { text: 'Adjust Budget', onPress: () => setShowAnalyticsModal(true) },
              { text: 'Dismiss', onPress: () => setBudgetAlerts(false) }
            ]
          );
        }
      }
      
      setExpenses(expensesList);
      setLoading(false);
    } catch (error) {
      console.error('Error loading expenses:', error);
      Alert.alert('Error', 'Failed to load expenses. Please try again.');
    } finally {
      setLoading(false);
    }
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
      await addDoc(collection(db, 'transactions'), {
        userId: userProfile?.uid || auth.currentUser?.uid,
        description,
        amount: parseFloat(amount),
        category,
        type: 'expense',
        date: new Date().toISOString(),
        createdAt: new Date()
      });

      // Show notification
      notificationService.showTransactionNotification('debit', parseFloat(amount), description);

      // Reset form
      setDescription('');
      setAmount('');
      setCategory('Food');
      setShowExpenseModal(false);
      
      await loadExpenses();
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
      
      // Create payment description based on method
      let paymentDescription = '';
      if (paymentMethod === 'eSewa') {
        paymentDescription = `Money added via eSewa - Phone: ${phoneNumber}`;
      } else if (paymentMethod === 'Bank') {
        paymentDescription = `Money added via Bank Transfer - Bank: ${bankName}, Account: ${accountName}`;
      } else {
        paymentDescription = `Money added via ${paymentMethod}`;
      }
      
      await addDoc(collection(db, 'transactions'), {
        userId: userProfile?.uid || auth.currentUser?.uid,
        description: paymentDescription,
        amount: parseFloat(paymentAmount),
        type: 'income',
        category: 'Income',
        paymentMethod: paymentMethod,
        date: new Date().toISOString(),
        phoneNumber: paymentMethod === 'eSewa' ? phoneNumber : null,
        bankName: paymentMethod === 'Bank' ? bankName : null,
        bankNumber: paymentMethod === 'Bank' ? bankNumber : null,
        accountName: paymentMethod === 'Bank' ? accountName : null,
      });

      // Show notification
      notificationService.showPaymentSuccess(parseFloat(paymentAmount), paymentMethod);

      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
        setShowPaymentModal(false);
        setPaymentAmount('');
        setPhoneNumber('');
        setBankName('');
        setBankNumber('');
        setAccountName('');
        setPaymentNote('');
        setPaymentMethod('eSewa');
      }, 2000);

      await loadExpenses();
    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert('Error', 'Payment failed');
    } finally {
      setPaymentProcessing(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await signOut(auth);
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

  // Camera and Scanner functions
  const handleScanPay = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    setCameraPermission(status);
    
    if (status !== 'granted') {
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
    
    setShowScannerModal(true);
    setScannedData(null);
    setScannerMode('scan'); // Start in scan mode
  };

  const handleBarcodeScanned = ({ type, data }) => {
    setScannedData(data);
    setShowScannerModal(false);
    
    if (data) {
      Alert.alert('QR Code Scanned', `Scanned data: ${data}`);
    }
  };

  const closeScanner = () => {
    setShowScannerModal(false);
    setScannedData(null);
    setScannerMode('scan');
  };

  const generateUserQRData = () => {
    // Generate QR code data for receiving payments
    const userData = {
      userId: auth.currentUser?.uid,
      email: userProfile?.email,
      phoneNumber: userProfile?.phoneNumber,
      name: `${userProfile?.firstName} ${userProfile?.lastName}`,
      type: 'payment_request',
      timestamp: new Date().toISOString()
    };
    return `smartwallet://receive?data=${encodeURIComponent(JSON.stringify(userData))}`;
  };

  const balance = getBalance();
  const totalExpenses = getTotalExpenses();

  const updateLanguage = async (language) => {
    try {
      // Update local state
      if (userProfile) {
        setUserProfile({
          ...userProfile,
          language
        });
      }
      
      // Update in Firestore
      if (auth.currentUser) {
        const usersQuery = query(
          collection(db, 'users'),
          where('email', '==', auth.currentUser.email)
        );
        const userSnapshot = await getDocs(usersQuery);
        
        if (!userSnapshot.empty) {
          const userDoc = userSnapshot.docs[0];
          await updateDoc(userDoc.ref, {
            language,
            updatedAt: new Date()
          });
        }
      }
      
      Alert.alert(
        'Language Updated',
        `Language has been set to ${language === 'nepali' ? 'नेपाली (Nepali)' : 'English'}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error updating language:', error);
      Alert.alert('Error', 'Failed to update language. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Good morning,</Text>
              <Text style={styles.userName}>{userProfile?.firstName || 'User'}</Text>
            </View>
            <TouchableOpacity style={styles.profileButton} onPress={() => setShowProfileModal(true)}>
              <Ionicons name="person-outline" size={24} color="#667eea" />
            </TouchableOpacity>
          </View>
        </View>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>Total Balance</Text>
            <TouchableOpacity style={styles.refreshButton} onPress={loadExpenses}>
              <Ionicons name="refresh-outline" size={20} color="#667eea" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>रू{balance.toFixed(2)}</Text>
          <View style={styles.balanceStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Income</Text>
              <Text style={styles.statValuePositive}>+रू{getTotalIncome().toFixed(2)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Expenses</Text>
              <Text style={styles.statValueNegative}>-रू{totalExpenses.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={styles.quickActionCard} onPress={() => setShowExpenseModal(true)}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#FF6B6B' }]}>
                <Ionicons name="remove-outline" size={24} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Add Expense</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionCard} onPress={() => setShowPaymentModal(true)}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#4ECDC4' }]}>
                <Ionicons name="add-outline" size={24} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Add Money</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionCard} onPress={handleScanPay}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#10B981' }]}>
                <Ionicons name="qr-code-outline" size={24} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Scan & Pay</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionCard}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#8B5CF6' }]}>
                <Ionicons name="bar-chart-outline" size={24} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Analytics</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* RECENT TRANSACTIONS */}
        <View style={styles.transactionsSection}>
          <View style={styles.transactionsHeader}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AllTransactions', { 
              biometricUser: route.params?.biometricUser,
              userId: userProfile?.uid || auth.currentUser?.uid
            })}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {expenses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={48} color="#E5E7EB" />
              <Text style={styles.emptyStateText}>No transactions yet</Text>
              <Text style={styles.emptyStateSubtext}>Add your first expense to get started</Text>
            </View>
          ) : (
            expenses.slice(0, 5).map((expense, index) => (
              <View key={expense.id} style={styles.transactionItem}>
                <View style={styles.transactionLeft}>
                  <View style={[styles.transactionIcon, { backgroundColor: categories.find(c => c.id === expense.category)?.color + '20' }]}>
                    <Text style={styles.transactionIconText}>
                      {categories.find(c => c.id === expense.category)?.name?.split(' ')[0]}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.transactionDescription}>{expense.description}</Text>
                    <Text style={styles.transactionDate}>{new Date(expense.date).toLocaleDateString()}</Text>
                  </View>
                </View>
                <Text style={styles.transactionAmount}>-रू{expense.amount.toFixed(2)}</Text>
              </View>
            ))
          )}
        </View>

        {/* SPENDING OVERVIEW */}
        <View style={styles.spendingSection}>
          <Text style={styles.sectionTitle}>Spending Overview</Text>
          <View style={styles.spendingCard}>
            <Text style={styles.spendingLabel}>This Month</Text>
            <Text style={styles.spendingAmount}>रू{totalExpenses.toFixed(2)}</Text>
            <View style={styles.spendingBar}>
              <View style={[styles.spendingProgress, { width: `${Math.min((totalExpenses / 5000) * 100, 100)}%` }]} />
            </View>
            <Text style={styles.spendingLimit}>Budget: रू5,000</Text>
          </View>
        </View>
      </ScrollView>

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
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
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
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          {paymentSuccess ? (
            <View style={styles.successContainer}>
              <Ionicons name="checkmark-circle" size={80} color="#10B981" />
              <Text style={styles.successTitle}>Payment Successful!</Text>
              <Text style={styles.successMessage}>रू{paymentAmount} added to your wallet</Text>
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
                  {paymentProcessing ? 'Processing...' : `Add रू${paymentAmount || '0.00'}`}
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
                    onPress={() => setScannerMode('receive')}
                  >
                    <Ionicons name="qr-code" size={20} color="#fff" />
                    <Text style={styles.scannerModeButtonText}>Show My QR Code</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.receiveContainer}>
              <View style={styles.scannerHeader}>
                <TouchableOpacity style={styles.scannerCloseButton} onPress={closeScanner}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.scannerTitle}>Receive Payment</Text>
                <View style={styles.scannerPlaceholder} />
              </View>
              
              <View style={styles.receiveContent}>
                <View style={styles.qrCodeContainer}>
                  <View style={styles.qrCodeDisplay}>
                    <View style={styles.qrCodePlaceholder}>
                      <Ionicons name="checkmark-circle" size={80} color="#667eea" />
                      <Text style={styles.qrCodeGeneratedText}>QR Code Generated</Text>
                    </View>
                    <Text style={styles.qrCodeText}>Your QR Code</Text>
                    <Text style={styles.qrCodeSubtext}>
                      {userProfile?.firstName} {userProfile?.lastName}
                    </Text>
                    <Text style={styles.qrCodePhone}>
                      {userProfile?.phoneNumber || 'No phone number'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.receiveInfo}>
                  <Text style={styles.receiveTitle}>Share your QR code</Text>
                  <Text style={styles.receiveDescription}>
                    Show this QR code to someone to receive money directly to your Smart Wallet
                  </Text>
                </View>
                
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
            <Text style={styles.modalTitle}>Profile</Text>
            <TouchableOpacity onPress={() => setShowProfileModal(false)}>
              <Ionicons name="close" size={24} color="#666" />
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
              <Text style={styles.profileSectionTitle}>Account Information</Text>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>First Name</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.firstName || 'Not set'}</Text>
              </View>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Middle Name</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.middleName || 'Not set'}</Text>
              </View>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Last Name</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.lastName || 'Not set'}</Text>
              </View>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Email</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.email || 'Not set'}</Text>
              </View>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Phone Number</Text>
                <Text style={styles.profileInfoValue}>{userProfile?.phoneNumber || 'Not set'}</Text>
              </View>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Member Since</Text>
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
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>Language Settings</Text>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Preferred Language</Text>
                <TouchableOpacity 
                  style={styles.languageDropdown}
                  onPress={() => setShowLanguageDropdown(!showLanguageDropdown)}
                >
                  <Text style={styles.languageDropdownText}>
                    {nepaliLanguages.find(lang => lang.code === selectedLanguage)?.name || 'नेपाली'}
                  </Text>
                  <Ionicons 
                    name={showLanguageDropdown ? 'chevron-up' : 'chevron-down'} 
                    size={16} 
                    color="#667eea" 
                  />
                </TouchableOpacity>
                
                {showLanguageDropdown && (
                  <View style={styles.languageDropdownList}>
                    <ScrollView style={{maxHeight: 200}}>
                      {nepaliLanguages.map((language) => (
                        <TouchableOpacity
                          key={language.code}
                          style={[
                            styles.languageDropdownItem,
                            selectedLanguage === language.code && styles.languageDropdownItemSelected
                          ]}
                          onPress={() => {
                            setSelectedLanguage(language.code);
                            setShowLanguageDropdown(false);
                            updateLanguage(language.code);
                          }}
                        >
                          <Text style={[
                            styles.languageDropdownItemText,
                            selectedLanguage === language.code && styles.languageDropdownItemTextSelected
                          ]}>
                            {language.name}
                          </Text>
                          <Text style={styles.languageDropdownItemEnglish}>
                            {language.englishName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>

            {/* Biometric Settings */}
            {biometricSupported && (
              <View style={styles.profileSection}>
                <Text style={styles.profileSectionTitle}>Biometric Access</Text>
                
                <View style={styles.biometricSettingsContainer}>
                  <View style={styles.biometricInfo}>
                    <Ionicons 
                      name={biometricEnrolled ? "finger-print" : "finger-print-outline"} 
                      size={24} 
                      color={biometricEnrolled ? "#667eea" : "#999"} 
                    />
                    <View style={styles.biometricTextContainer}>
                      <Text style={styles.biometricTitle}>
                        {biometricEnrolled ? "Biometric Authentication" : "Biometric Not Available"}
                      </Text>
                      <Text style={styles.biometricDescription}>
                        {biometricEnrolled 
                          ? "Use your fingerprint or face to login quickly" 
                          : "Set up biometric authentication in your device settings"
                        }
                      </Text>
                    </View>
                  </View>
                  
                  {biometricEnrolled && (
                    <TouchableOpacity 
                      style={[styles.biometricToggle, biometricEnabled && styles.biometricToggleEnabled]}
                      onPress={toggleBiometricLogin}
                    >
                      <Ionicons 
                        name={biometricEnabled ? "checkmark" : "close"} 
                        size={16} 
                        color="#fff" 
                      />
                    </TouchableOpacity>
                  )}
                </View>
                
                {biometricEnrolled && (
                  <Text style={styles.biometricStatus}>
                    {biometricEnabled ? "Biometric login is enabled" : "Biometric login is disabled"}
                  </Text>
                )}
              </View>
            )}

            {/* Account Stats */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>Account Statistics</Text>
              
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{expenses.length}</Text>
                  <Text style={styles.statLabel}>Transactions</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{categories.length}</Text>
                  <Text style={styles.statLabel}>Categories</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{paymentMethods.length}</Text>
                  <Text style={styles.statLabel}>Payment Methods</Text>
                </View>
              </View>
            </View>

            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Text style={styles.logoutButtonText}>Log Out</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FF', // Light purple tint
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  
  // Header Styles
  header: {
    backgroundColor: '#fff',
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
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    fontFamily: 'System',
    marginTop: 4,
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F4FF', // Light purple
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#667eea',
  },
  
  // Balance Card
  balanceCard: {
    backgroundColor: '#fff',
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
  balanceLabel: {
    fontSize: 16,
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0F4FF', // Light purple
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1F2937',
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
    color: '#8B5CF6', // Purple accent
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
    color: '#667eea', // Purple accent
    fontFamily: 'System',
    marginBottom: 15,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F0F4FF',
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
    fontSize: 12,
    fontWeight: '600',
    color: '#667eea', // Purple accent
    fontFamily: 'System',
    textAlign: 'center',
  },
  
  // Transactions
  transactionsSection: {
    backgroundColor: '#fff',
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
    color: '#667eea', // Purple accent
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
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
    marginTop: 10,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'System',
    marginTop: 4,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4FF', // Light purple
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F4FF', // Light purple
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionIconText: {
    fontSize: 16,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'System',
  },
  transactionDate: {
    fontSize: 12,
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#EF4444',
    fontFamily: 'System',
  },
  
  // Spending Overview
  spendingSection: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  spendingCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F0F4FF',
  },
  spendingLabel: {
    fontSize: 14,
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
    marginBottom: 8,
  },
  spendingAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    fontFamily: 'System',
    marginBottom: 15,
  },
  spendingBar: {
    height: 8,
    backgroundColor: '#F0F4FF', // Light purple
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
    color: '#8B5CF6', // Purple accent
    fontFamily: 'System',
  },
  
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8F9FF', // Light purple tint
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4FF', // Light purple
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#667eea', // Purple accent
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
    color: '#667eea', // Purple accent
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#F0F4FF', // Light purple
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: '#fff',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F4FF', // Light purple
    marginRight: 10,
  },
  categoryChipSelected: {
    backgroundColor: '#667eea',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#667eea', // Purple accent
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F8F9FF', // Light purple
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F0F4FF', // Light purple
  },
  paymentMethodSelected: {
    borderColor: '#667eea',
    backgroundColor: '#F0F4FF', // Light purple
  },
  paymentMethodIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  paymentMethodName: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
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
    color: '#667eea', // Purple accent
    marginTop: 20,
  },
  successMessage: {
    fontSize: 16,
    color: '#8B5CF6', // Purple accent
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
    backgroundColor: '#000',
  },
  receiveContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  qrCodeContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  qrCodeDisplay: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  qrCodeInfo: {
    alignItems: 'center',
    marginTop: 10,
  },
  qrCodeGeneratedText: {
    fontSize: 12,
    color: '#667eea',
    fontWeight: 'bold',
    marginTop: 10,
  },
  qrCodePlaceholder: {
    width: 200,
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  qrCodeIconContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#F0F4FF',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  qrCodeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 10,
  },
  qrCodeSubtext: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: '600',
    marginTop: 5,
  },
  qrCodePhone: {
    fontSize: 14,
    color: '#8B5CF6',
    marginTop: 3,
    fontWeight: '500',
  },
  receiveInfo: {
    alignItems: 'center',
    marginBottom: 40,
  },
  receiveTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  receiveDescription: {
    fontSize: 14,
    color: '#ccc',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Profile Modal Styles
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4FF',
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
    color: '#1F2937',
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: '#8B5CF6',
  },
  profileSection: {
    paddingVertical: 20,
  },
  profileSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 15,
  },
  profileInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4FF',
  },
  profileInfoLabel: {
    fontSize: 14,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  profileInfoValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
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
  biometricSettingsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  biometricInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  biometricTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  biometricTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  biometricDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  biometricToggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  biometricToggleEnabled: {
    backgroundColor: '#667eea',
  },
  biometricStatus: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
    fontStyle: 'italic',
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
    borderColor: '#E5E7EB',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  languageOptionSelected: {
    borderColor: '#667eea',
    backgroundColor: '#F0F4FF',
  },
  languageOptionText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  languageOptionTextSelected: {
    color: '#667eea',
    fontWeight: '600',
  },
  
  // Language Dropdown Styles
  languageDropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  languageDropdownText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    flex: 1,
  },
  languageDropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
  },
  languageDropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  languageDropdownItemSelected: {
    backgroundColor: '#F0F4FF',
    borderBottomColor: '#667eea',
  },
  languageDropdownItemText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    textAlign: 'left',
    flex: 1,
  },
  languageDropdownItemTextSelected: {
    color: '#667eea',
    fontWeight: '600',
  },
  languageDropdownItemEnglish: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
    textAlign: 'right',
  },
});

export default DashboardScreen;
