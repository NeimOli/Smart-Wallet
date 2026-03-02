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
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { auth, db, enableNetwork } from '../firebase/config';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('esewa');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentNote, setPaymentNote] = useState('');

  const categories = [
    { id: 'Food', name: '🍔 Food', color: '#FF6B6B' },
    { id: 'Transport', name: '🚗 Transport', color: '#4ECDC4' },
    { id: 'Shopping', name: '🛍️ Shopping', color: '#45B7D1' },
    { id: 'Entertainment', name: '🎬 Entertainment', color: '#96CEB4' },
    { id: 'Bills', name: '📄 Bills', color: '#FFEAA7' },
    { id: 'Health', name: '🏥 Health', color: '#DDA0DD' },
    { id: 'Other', name: '📦 Other', color: '#B8B8B8' }
  ];

  useEffect(() => {
    // Ensure Firebase stays online on app start
    enableNetwork(db)
      .then(() => {
        console.log('Firebase Firestore is online');
      })
      .catch((error) => {
        console.error('Error enabling Firebase network:', error);
      });

    const unsubscribe = auth.onAuthStateChanged(user => {
      setUser(user);
      if (user) {
        loadExpenses();
      } else {
        // Navigate to login if user is not authenticated
        navigation.replace('Login');
      }
    });

    // Periodically check and ensure Firebase stays online
    const networkCheckInterval = setInterval(() => {
      enableNetwork(db)
        .then(() => {
          console.log('Firebase network check: Online');
        })
        .catch((error) => {
          console.error('Firebase network check failed:', error);
        });
    }, 30000);

    return () => {
      unsubscribe();
      clearInterval(networkCheckInterval);
    };
  }, []);

  const loadExpenses = async () => {
    setLoading(true);
    try {
      // Ensure Firebase is online before loading data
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
      // Try to re-enable network and retry once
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

  const handlePayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setPaymentProcessing(true);
    
    // Simulate payment processing
    setTimeout(() => {
      setPaymentProcessing(false);
      setPaymentSuccess(true);
      
      // Add payment as income/credit
      const newExpense = {
        userId: auth.currentUser.uid,
        description: `Payment via ${paymentMethod}`,
        amount: parseFloat(paymentAmount),
        category: 'Other',
        createdAt: new Date(),
        type: 'credit' // Mark as credit/income
      };
      
      addDoc(collection(db, 'expenses'), newExpense);
      setExpenses([newExpense, ...expenses]);
      setPaymentAmount('');
      
      setTimeout(() => {
        setPaymentSuccess(false);
        setShowPaymentModal(false);
        Alert.alert('Success', `Rs. ${paymentAmount} added to your wallet!`);
      }, 2000);
    }, 3000);
  };

  const addExpense = async () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'expenses'), {
        userId: auth.currentUser.uid,
        description,
        amount: parseFloat(amount),
        category,
        type: 'debit', // Mark as expense (debit transaction)
        createdAt: new Date()
      });
      
      setDescription('');
      setAmount('');
      loadExpenses();
      Alert.alert('Success', 'Expense added successfully!');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteExpense = async (expenseId) => {
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'expenses', expenseId));
      loadExpenses();
      Alert.alert('Success', 'Expense deleted successfully!');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const getTotalExpenses = () => {
    return expenses.reduce((total, expense) => total + expense.amount, 0);
  };

  const getBalance = () => {
    // Calculate total expenses (debit transactions)
    const totalExpenses = expenses
      .filter(expense => expense.type !== 'credit') // Only count actual expenses
      .reduce((total, expense) => total + expense.amount, 0);
    
    // Calculate total income (credit transactions)
    const totalIncome = expenses
      .filter(expense => expense.type === 'credit') // Only count payments
      .reduce((total, expense) => total + expense.amount, 0);
    
    // Balance = Income - Expenses
    return totalIncome - totalExpenses;
  };

  const getCategoryData = () => {
    const categoryTotals = {};
    expenses.forEach(expense => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });

    return Object.entries(categoryTotals).map(([category, amount], index) => {
      const categoryInfo = categories.find(cat => cat.id === category);
      return {
        name: categoryInfo?.name || category,
        population: amount,
        color: categoryInfo?.color || '#B8B8B8',
        legendFontColor: '#333',
        legendFontSize: 12
      };
    });
  };

  const getMonthlyData = () => {
    const monthlyData = {};
    expenses.forEach(expense => {
      const month = new Date(expense.createdAt).toLocaleDateString('en-US', { month: 'short' });
      monthlyData[month] = (monthlyData[month] || 0) + expense.amount;
    });

    return {
      labels: Object.keys(monthlyData).slice(-6),
      datasets: [{
        data: Object.values(monthlyData).slice(-6)
      }]
    };
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await signOut(auth);
      
      // Clear all local state
      setUser(null);
      setExpenses([]);
      setDescription('');
      setAmount('');
      setCategory('Food');
      setPaymentAmount('');
      setPaymentNote('');
      setShowPaymentModal(false);
      
      // Navigate to login screen with refresh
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

  return (
    <LinearGradient colors={['#f5f7fa', '#c3cfe2']} style={styles.gradient}>
      <View style={styles.container}>
        {/* Smart Wallet Header - Professional Design */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text style={styles.appTitle}>Smart Wallet</Text>
              <Text style={styles.appSubtitle}>Expense Tracker</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.userGreeting}>Welcome back!</Text>
            </View>
          </View>
        </View>

        {/* Balance Card - Enhanced Design */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceTop}>
            <View style={styles.balanceInfo}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceAmount}>Rs. {getBalance().toFixed(2)}</Text>
            </View>
            <TouchableOpacity style={styles.quickAddButton} onPress={() => setShowPaymentModal(true)}>
              <Ionicons name="add-circle" size={24} color="#fff" />
              <Text style={styles.quickAddText}>Add Money</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.balanceBottom}>
            <View style={styles.balanceStat}>
              <Text style={styles.statLabel}>Income</Text>
              <Text style={styles.statValue}>Rs. {expenses.filter(expense => expense.type === 'credit').reduce((sum, expense) => sum + expense.amount, 0).toFixed(2)}</Text>
            </View>
            <View style={styles.balanceStat}>
              <Text style={styles.statLabel}>Expenses</Text>
              <Text style={styles.statValue}>Rs. {expenses.filter(expense => expense.type !== 'credit').reduce((sum, expense) => sum + expense.amount, 0).toFixed(2)}</Text>
            </View>
            <View style={[styles.balanceStat, styles.balanceStatBorder]}>
              <Text style={styles.statLabel}>Balance</Text>
              <Text style={[styles.statValue, getBalance() >= 0 ? styles.positiveBalance : styles.negativeBalance]}>
                Rs. {getBalance().toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💰 Add Expense</Text>
            
            <View style={styles.inputContainer}>
              <Ionicons name="create" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Description"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="cash" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Amount"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.categoryLabel}>Category</Text>
            <View style={styles.categoryContainer}>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryButton,
                    category === cat.id && { backgroundColor: cat.color }
                  ]}
                  onPress={() => setCategory(cat.id)}
                >
                  <Text style={[
                    styles.categoryText,
                    category === cat.id && styles.selectedCategoryText
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.addButton} onPress={addExpense} disabled={loading}>
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.addButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>📊 Expense Overview</Text>
            <Text style={styles.totalAmount}>Total: Rs. {getTotalExpenses().toFixed(2)}</Text>
            {getCategoryData().length > 0 && (
              <PieChart
                data={getCategoryData()}
                width={width - 40}
                height={200}
                chartConfig={{
                  backgroundColor: '#fff',
                  backgroundGradientFrom: '#fff',
                  backgroundGradientTo: '#fff',
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                center={[10, 10]}
                absolute
              />
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>📈 Monthly Trend</Text>
            {getMonthlyData().labels.length > 0 && (
              <BarChart
                data={getMonthlyData()}
                width={width - 40}
                height={200}
                chartConfig={{
                  backgroundColor: '#fff',
                  backgroundGradientFrom: '#fff',
                  backgroundGradientTo: '#fff',
                  color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
                }}
                style={styles.chart}
              />
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>📋 Recent Expenses</Text>
            {expenses.slice(0, 5).map(expense => (
              <View key={expense.id} style={styles.expenseItem}>
                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseDescription}>{expense.description}</Text>
                  <Text style={styles.expenseCategory}>{expense.category}</Text>
                </View>
                <View style={styles.expenseAmount}>
                  <Text style={styles.amount}>Rs. {expense.amount.toFixed(2)}</Text>
                  <TouchableOpacity 
                    style={styles.deleteButton} 
                    onPress={() => deleteExpense(expense.id)}
                  >
                    <Ionicons name="trash" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out" size={20} color="#fff" />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Payment Modal - Professional Design */}
        <Modal
          visible={showPaymentModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowPaymentModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentModal}>
              <View style={styles.paymentHeader}>
                <View style={styles.paymentHeaderLeft}>
                  <View style={styles.paymentIcon}>
                    <Ionicons name="wallet" size={24} color="#667eea" />
                  </View>
                  <View style={styles.paymentHeaderText}>
                    <Text style={styles.paymentTitle}>Add Money</Text>
                    <Text style={styles.paymentSubtitle}>Choose payment method</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                  <Ionicons name="close" size={24} color="#667eea" />
                </TouchableOpacity>
              </View>

              {!paymentSuccess ? (
                <>
                  <View style={styles.paymentMethods}>
                    <TouchableOpacity 
                      style={[styles.paymentMethod, paymentMethod === 'esewa' && styles.selectedPaymentMethod]}
                      onPress={() => setPaymentMethod('esewa')}
                    >
                      <View style={styles.paymentMethodIcon}>
                        <Text style={styles.paymentMethodEmoji}>📱</Text>
                      </View>
                      <Text style={styles.paymentMethodName}>eSewa</Text>
                      <Text style={styles.paymentMethodDesc}>Mobile Payment</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.paymentMethod, paymentMethod === 'khalti' && styles.selectedPaymentMethod]}
                      onPress={() => setPaymentMethod('khalti')}
                    >
                      <View style={styles.paymentMethodIcon}>
                        <Text style={styles.paymentMethodEmoji}>🏦</Text>
                      </View>
                      <Text style={styles.paymentMethodName}>Khalti</Text>
                      <Text style={styles.paymentMethodDesc}>Digital Wallet</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.paymentMethod, paymentMethod === 'bank' && styles.selectedPaymentMethod]}
                      onPress={() => setPaymentMethod('bank')}
                    >
                      <View style={styles.paymentMethodIcon}>
                        <Text style={styles.paymentMethodEmoji}>🏛️</Text>
                      </View>
                      <Text style={styles.paymentMethodName}>Bank</Text>
                      <Text style={styles.paymentMethodDesc}>Bank Transfer</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.paymentInputContainer}>
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Amount (Rs.)</Text>
                      <TextInput
                        style={styles.paymentInput}
                        placeholder="Enter amount"
                        value={paymentAmount}
                        onChangeText={setPaymentAmount}
                        keyboardType="numeric"
                        maxLength={10}
                      />
                    </View>
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Payment Note</Text>
                      <TextInput
                        style={styles.paymentInput}
                        placeholder="Optional note"
                        value={paymentNote}
                        onChangeText={setPaymentNote}
                        maxLength={50}
                      />
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={styles.paymentButton}
                    onPress={handlePayment}
                    disabled={paymentProcessing}
                  >
                    {paymentProcessing ? (
                      <View style={styles.paymentProcessing}>
                        <Ionicons name="refresh" size={20} color="#fff" />
                        <Text style={styles.paymentButtonText}>Processing...</Text>
                      </View>
                    ) : (
                      <View style={styles.paymentButtonContent}>
                        <Ionicons name="wallet" size={20} color="#fff" />
                        <Text style={styles.paymentButtonText}>Pay with {paymentMethod}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.successContainer}>
                  <View style={styles.successIcon}>
                    <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
                  </View>
                  <Text style={styles.successTitle}>Payment Successful!</Text>
                  <Text style={styles.successMessage}>Rs. {paymentAmount} added to your wallet</Text>
                  <Text style={styles.successSubMessage}>Transaction ID: TXN{Date.now()}</Text>
                  <TouchableOpacity 
                    style={styles.doneButton}
                    onPress={() => {
                      setPaymentSuccess(false);
                      setShowPaymentModal(false);
                    }}
                  >
                    <Text style={styles.doneButtonText}>Done</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      </View>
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
  header: {
    backgroundColor: '#667eea',
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  appSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  userGreeting: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#333',
    fontSize: 16,
    paddingVertical: 15,
  },
  categoryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  categoryButton: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 25,
    marginRight: 10,
    marginBottom: 10,
  },
  categoryText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  selectedCategoryText: {
    color: '#fff',
  },
  addButton: {
    backgroundColor: '#667eea',
    borderRadius: 15,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 20,
    textAlign: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  expenseCategory: {
    fontSize: 14,
    color: '#666',
  },
  expenseAmount: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  deleteButton: {
    backgroundColor: '#ff6b6b',
    borderRadius: 20,
    padding: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  logoutButton: {
    backgroundColor: '#ff6b6b',
    borderRadius: 15,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  balanceCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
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
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  quickAddButton: {
    backgroundColor: '#667eea',
    borderRadius: 15,
    padding: 12,
    alignItems: 'center',
    flexDirection: 'row',
  },
  quickAddText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  balanceBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceStat: {
    flex: 1,
    alignItems: 'center',
  },
  balanceStatBorder: {
    borderLeftWidth: 1,
    borderLeftColor: '#e9ecef',
    borderRightWidth: 1,
    borderRightColor: '#e9ecef',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  positiveBalance: {
    color: '#4CAF50',
  },
  negativeBalance: {
    color: '#f44336',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    margin: 20,
    width: width - 40,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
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
