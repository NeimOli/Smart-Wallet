import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { signOut } from 'firebase/auth';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
    where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { auth, db, enableNetwork } from '../firebase/config';
import notificationService from '../utils/notifications';

const DashboardScreen = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 380;
  const isMediumScreen = width >= 380 && width < 768;
  const isLargeScreen = width >= 768;

  // Responsive sizing functions
  const getHeaderPadding = () => {
    if (isSmallScreen) return 40;
    if (isMediumScreen) return 50;
    return 60;
  };

  const getBalanceCardPadding = () => {
    if (isSmallScreen) return 16;
    if (isMediumScreen) return 20;
    return 24;
  };

  const getBalanceAmountSize = () => {
    if (isSmallScreen) return 28;
    if (isMediumScreen) return 36;
    return 42;
  };

  const getSectionTitleSize = () => {
    if (isSmallScreen) return 18;
    if (isMediumScreen) return 20;
    return 22;
  };

  const getQuickActionSize = () => {
    if (isSmallScreen) return 80;
    if (isMediumScreen) return 100;
    return 120;
  };

  const getChartHeight = () => {
    if (isSmallScreen) return 180;
    if (isMediumScreen) return 200;
    return 220;
  };

  const getTransactionPadding = () => {
    if (isSmallScreen) return 12;
    if (isMediumScreen) return 16;
    return 20;
  };

  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [loading, setLoading] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('eSewa');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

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
    { id: 'Khalti', name: 'Khalti', icon: '💰', color: '#10B981' },
    { id: 'Bank', name: 'Bank Transfer', icon: '🏦', color: '#F59E0B' }
  ];

  const loadUserProfile = async () => {
    try {
      await enableNetwork(db);
      const q = query(
        collection(db, 'users'),
        where('uid', '==', auth.currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data();
        setUserProfile(userData);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  useEffect(() => {
    console.log('DashboardScreen: Component mounted');
    
    // Ensure Firebase stays online on app start
    enableNetwork(db)
      .then(() => {
        console.log('DashboardScreen: Firebase Firestore is online');
      })
      .catch((error) => {
        console.error('DashboardScreen: Error enabling Firebase network:', error);
      });

    const unsubscribe = auth.onAuthStateChanged(user => {
      console.log('DashboardScreen: Auth state changed in Dashboard:', user ? 'User logged in' : 'User logged out');
      setUser(user);
      if (user) {
        loadExpenses();
        loadUserProfile();
      } else {
        // Navigate to login if user is not authenticated
        navigation.replace('Login');
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const loadExpenses = async () => {
    setLoading(true);
    try {
      await enableNetwork(db);
      const q = query(
        collection(db, 'expenses'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const expensesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setExpenses(expensesData);
    } catch (error) {
      console.error('Error loading expenses:', error);
      try {
        await enableNetwork(db);
        const q = query(
          collection(db, 'expenses'),
          where('userId', '==', auth.currentUser.uid),
          orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        const expensesData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setExpenses(expensesData);
      } catch (retryError) {
        console.error('Retry failed:', retryError);
      }
    } finally {
      setLoading(false);
    }
  };

  const addExpense = async () => {
    if (!description || !amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please fill in all fields with valid values');
      return;
    }

    try {
      await enableNetwork(db);
      const expenseData = {
        userId: auth.currentUser.uid,
        description,
        amount: parseFloat(amount),
        category,
        type: 'debit',
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'expenses'), expenseData);
      
      // Show notification for expense added
      notificationService.showTransactionNotification('debit', parseFloat(amount), description);
      
      setDescription('');
      setAmount('');
      setCategory('Food');
      setShowExpenseModal(false);
      loadExpenses();
      Alert.alert('Success', 'Expense added successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to add expense');
    }
  };

  const deleteExpense = async (id) => {
    try {
      await deleteDoc(doc(db, 'expenses', id));
      loadExpenses();
      Alert.alert('Success', 'Expense deleted successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to delete expense');
    }
  };

  const getTotalExpenses = () => {
    return expenses.reduce((total, expense) => total + expense.amount, 0);
  };

  const getBalance = () => {
    const income = expenses
      .filter(expense => expense.type === 'credit')
      .reduce((total, expense) => total + expense.amount, 0);
    const expensesTotal = expenses
      .filter(expense => expense.type === 'debit')
      .reduce((total, expense) => total + expense.amount, 0);
    return income - expensesTotal;
  };

  const getCategoryData = () => {
    const categoryTotals = {};
    expenses.forEach(expense => {
      if (expense.type === 'debit') {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
      }
    });
    
    return categories
      .filter(cat => categoryTotals[cat.id])
      .map(cat => ({
        name: cat.name,
        amount: categoryTotals[cat.id],
        color: cat.color
      }));
  };

  const getMonthlyData = () => {
    const monthlyData = {};
    expenses.forEach(expense => {
      if (expense.type === 'debit') {
        const month = new Date(expense.createdAt.toDate()).toLocaleString('default', { month: 'short' });
        monthlyData[month] = (monthlyData[month] || 0) + expense.amount;
      }
    });
    return {
      labels: Object.keys(monthlyData).slice(-6),
      datasets: [{
        data: Object.values(monthlyData).slice(-6)
      }]
    };
  };

  const handlePayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setPaymentProcessing(true);
    try {
      await enableNetwork(db);
      const paymentData = {
        userId: auth.currentUser.uid,
        description: `Payment via ${paymentMethod}${paymentNote ? ': ' + paymentNote : ''}`,
        amount: parseFloat(paymentAmount),
        category: 'Income',
        type: 'credit',
        paymentMethod,
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'expenses'), paymentData);
      
      // Show payment success notification
      notificationService.showPaymentSuccess(parseFloat(paymentAmount), paymentMethod);
      
      setPaymentSuccess(true);
      setPaymentAmount('');
      setPaymentNote('');
      setPaymentMethod('eSewa');
      loadExpenses();
      
      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess(false);
        setPaymentProcessing(false);
      }, 2000);
    } catch (error) {
      Alert.alert('Error', 'Payment failed');
      setPaymentProcessing(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await signOut(auth);
      
      setUser(null);
      setExpenses([]);
      setDescription('');
      setAmount('');
      setCategory('Food');
      setPaymentAmount('');
      setPaymentNote('');
      setShowExpenseModal(false);
      setShowPaymentModal(false);
      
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

  const balance = getBalance();
  const totalExpenses = getTotalExpenses();
  const categoryData = getCategoryData();
  const monthlyData = getMonthlyData();

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* HEADER SECTION */}
        <View style={[styles.headerSection, { paddingTop: getHeaderPadding() }]}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text style={styles.appTitle}>Smart Wallet</Text>
              <Text style={styles.appSubtitle}>Manage your finances smartly</Text>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.userGreeting}>
            <Text style={styles.greetingText}>Welcome back!</Text>
            <Text style={styles.userEmail}>{userProfile?.firstName || user?.email?.split('@')[0]}</Text>
          </View>
        </View>

        {/* BALANCE CARD SECTION */}
        <View style={styles.balanceSection}>
          <View style={[styles.balanceCard, { padding: getBalanceCardPadding() }]}>
            <View style={styles.balanceTop}>
              <View style={styles.balanceInfo}>
                <Text style={styles.balanceLabel}>Available Balance</Text>
                <Text style={[styles.balanceAmount, { fontSize: getBalanceAmountSize() }]}>${balance.toFixed(2)}</Text>
              </View>
              <TouchableOpacity style={styles.quickAddButton} onPress={() => setShowPaymentModal(true)}>
                <Ionicons name="add-circle-outline" size={24} color="#fff" />
                <Text style={styles.quickAddText}>Add Money</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.balanceBottom}>
              <View style={styles.balanceStat}>
                <Text style={styles.statLabel}>Income</Text>
                <Text style={[styles.statValue, styles.positiveBalance]}>
                  ${(balance + totalExpenses).toFixed(2)}
                </Text>
              </View>
              <View style={[styles.balanceStat, styles.balanceStatBorder]}>
                <Text style={styles.statLabel}>Expenses</Text>
                <Text style={[styles.statValue, styles.negativeBalance]}>
                  ${totalExpenses.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS SECTION */}
        <View style={styles.quickActionsSection}>
          <Text style={[styles.sectionTitle, { fontSize: getSectionTitleSize() }]}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={[styles.quickActionCard, { width: getQuickActionSize() }]} onPress={() => setShowExpenseModal(true)}>
              <View style={styles.quickActionIcon}>
                <Ionicons name="add-outline" size={28} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Add Expense</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickActionCard, { width: getQuickActionSize() }]} onPress={() => setShowPaymentModal(true)}>
              <View style={styles.quickActionIcon}>
                <Ionicons name="wallet-outline" size={28} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Add Money</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickActionCard, { width: getQuickActionSize() }]} onPress={loadExpenses}>
              <View style={styles.quickActionIcon}>
                <Ionicons name="refresh-outline" size={28} color="#fff" />
              </View>
              <Text style={styles.quickActionText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CHARTS SECTION */}
        <View style={styles.chartsSection}>
          <Text style={[styles.sectionTitle, { fontSize: getSectionTitleSize() }]}>Analytics</Text>
          
          {/* Pie Chart */}
          {categoryData.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Expenses by Category</Text>
              <PieChart
                data={categoryData.map(cat => ({
                  name: cat.name,
                  amount: cat.amount,
                  color: cat.color
                }))}
                width={width - 40}
                height={getChartHeight()}
                chartConfig={{
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                }}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="15"
                center={[10, 10]}
                absolute
              />
            </View>
          )}

          {/* Bar Chart */}
          {monthlyData.labels.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Monthly Trends</Text>
              <BarChart
                data={monthlyData}
                width={width - 40}
                height={getChartHeight()}
                chartConfig={{
                  backgroundColor: 'transparent',
                  backgroundGradientFrom: '#1E293B',
                  backgroundGradientTo: '#1E293B',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  style: {
                    borderRadius: 16
                  }
                }}
                style={styles.chartStyle}
              />
            </View>
          )}
        </View>

        {/* RECENT TRANSACTIONS SECTION */}
        <View style={styles.transactionsSection}>
          <View style={styles.transactionsHeader}>
            <Text style={[styles.sectionTitle, { fontSize: getSectionTitleSize() }]}>Recent Transactions</Text>
            <TouchableOpacity onPress={loadExpenses}>
              <Ionicons name="refresh-outline" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          
          {expenses.slice(0, 5).map(expense => (
            <View key={expense.id} style={[styles.transactionCard, { paddingVertical: getTransactionPadding() }]}>
              <View style={styles.transactionLeft}>
                <View style={styles.transactionIcon}>
                  <Text style={styles.transactionIconText}>
                    {categories.find(cat => cat.id === expense.category)?.name?.split(' ')[0] || '📦'}
                  </Text>
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionDescription}>{expense.description}</Text>
                  <Text style={styles.transactionCategory}>
                    {categories.find(cat => cat.id === expense.category)?.name || expense.category}
                  </Text>
                </View>
              </View>
              <View style={styles.transactionRight}>
                <Text style={[
                  styles.transactionAmount,
                  expense.type === 'credit' ? styles.positiveAmount : styles.negativeAmount
                ]}>
                  {expense.type === 'credit' ? '+' : '-'}${expense.amount.toFixed(2)}
                </Text>
                <TouchableOpacity onPress={() => deleteExpense(expense.id)}>
                  <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

      </ScrollView>

      {/* ADD EXPENSE MODAL */}
      <Modal
        visible={showExpenseModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowExpenseModal(false)}
      >
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.modalGradient}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Expense</Text>
            <TouchableOpacity onPress={() => setShowExpenseModal(false)}>
              <Ionicons name="close-outline" size={28} color="#fff" />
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
                placeholder="Enter amount"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      category === cat.id && styles.selectedCategoryChip,
                      { backgroundColor: category === cat.id ? cat.color : '#2D3748' }
                    ]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Text style={styles.categoryChipText}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            
            <TouchableOpacity style={styles.modalButton} onPress={addExpense}>
              <Text style={styles.modalButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </ScrollView>
        </LinearGradient>
      </Modal>

      {/* PAYMENT MODAL */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.modalGradient}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Money</Text>
            <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
              <Ionicons name="close-outline" size={28} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <View style={styles.paymentHeader}>
              <View style={styles.paymentIcon}>
                <Ionicons name="wallet-outline" size={48} color="#fff" />
              </View>
              <Text style={styles.paymentTitle}>Add Money to Wallet</Text>
              <Text style={styles.paymentSubtitle}>Choose your preferred payment method</Text>
            </View>
            
            <View style={styles.paymentMethods}>
              {paymentMethods.map(method => (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.paymentMethod,
                    paymentMethod === method.id && styles.selectedPaymentMethod
                  ]}
                  onPress={() => setPaymentMethod(method.id)}
                >
                  <View style={styles.paymentMethodIcon}>
                    <Text style={styles.paymentMethodEmoji}>{method.icon}</Text>
                  </View>
                  <View style={styles.paymentMethodInfo}>
                    <Text style={styles.paymentMethodName}>{method.name}</Text>
                    <Text style={styles.paymentMethodDesc}>
                      {method.id === 'eSewa' && 'Fast and secure payment'}
                      {method.id === 'Khalti' && 'Digital wallet solution'}
                      {method.id === 'Bank' && 'Direct bank transfer'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.paymentInputContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Amount ($)</Text>
                <TextInput
                  style={styles.input}
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  placeholder="Enter amount"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Note (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={paymentNote}
                  onChangeText={setPaymentNote}
                  placeholder="Add a note"
                  placeholderTextColor="#999"
                />
              </View>
            </View>
            
            <TouchableOpacity 
              style={[styles.paymentButton, paymentProcessing && styles.paymentButtonDisabled]}
              onPress={handlePayment}
              disabled={paymentProcessing}
            >
              {paymentSuccess ? (
                <View style={styles.successContainer}>
                  <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  <Text style={styles.successTitle}>Payment Successful!</Text>
                  <Text style={styles.successMessage}>Money added to your wallet</Text>
                </View>
              ) : (
                <View style={styles.paymentButtonContent}>
                  {paymentProcessing ? (
                    <Text style={styles.paymentButtonText}>Processing...</Text>
                  ) : (
                    <Text style={styles.paymentButtonText}>
                      Add ${paymentAmount || '0.00'} via {paymentMethod}
                    </Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
          </ScrollView>
        </LinearGradient>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  
  // HEADER SECTION
  headerSection: {
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  appSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 8,
  },
  userGreeting: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
  },
  greetingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },

  // BALANCE SECTION
  balanceSection: {
    marginBottom: 24,
  },
  balanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 20,
    backdropFilter: 'blur(10px)',
  },
  balanceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  balanceInfo: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  quickAddButton: {
    backgroundColor: '#4ADE80',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  quickAddText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  balanceBottom: {
    flexDirection: 'row',
  },
  balanceStat: {
    flex: 1,
  },
  balanceStatBorder: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.2)',
    paddingLeft: 20,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  positiveBalance: {
    color: '#4ADE80',
  },
  negativeBalance: {
    color: '#FF6B6B',
  },

  // QUICK ACTIONS SECTION
  quickActionsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    elevation: 10,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  paymentHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentIcon: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 10,
    marginRight: 15,
  },
  paymentHeaderText: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  paymentSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  paymentMethods: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  paymentMethod: {
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    minWidth: 80,
  },
  selectedPaymentMethod: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  paymentMethodIcon: {
    marginBottom: 8,
  },
  paymentMethodEmoji: {
    fontSize: 24,
  },
  paymentMethodName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  paymentMethodDesc: {
    fontSize: 10,
    color: '#666',
  },
  paymentInputContainer: {
    marginBottom: 30,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  paymentInput: {
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    color: '#333',
  },
  paymentButton: {
    backgroundColor: '#667eea',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 20,
  },
  paymentProcessing: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  successContainer: {
    alignItems: 'center',
    padding: 30,
  },
  successIcon: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 5,
  },
  successSubMessage: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
  },
  doneButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 30,
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default DashboardScreen;
