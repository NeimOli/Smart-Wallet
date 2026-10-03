import { Ionicons } from '@expo/vector-icons';
import { collection, deleteDoc, doc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebase/config';
import useLanguage from '../hooks/useLanguage';

const AllTransactionsScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, income, expense, micro

  // Get user ID from route params or auth
  const getUserId = () => {
    // First try route params (biometric login)
    if (route?.params?.biometricUser?.uid) {
      console.log('AllTransactionsScreen: Using biometric user ID from route:', route.params.biometricUser.uid);
      return route.params.biometricUser.uid;
    }
    // Then try direct userId from route params
    if (route?.params?.userId) {
      console.log('AllTransactionsScreen: Using direct user ID from route:', route.params.userId);
      return route.params.userId;
    }
    // Then try Firebase auth (regular login)
    if (auth.currentUser?.uid) {
      console.log('AllTransactionsScreen: Using Firebase auth user ID:', auth.currentUser.uid);
      return auth.currentUser.uid;
    }
    // Finally, try to get user ID from auth state
    console.log('AllTransactionsScreen: No user ID found in direct sources');
    return null;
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
    { id: 'Other', name: '📦 Other', color: '#B8B8B8' }
  ];

  const microCategories = [
    { id: 'Coffee', name: '☕ Coffee', color: '#8B4513' },
    { id: 'Snacks', name: '🍪 Snacks', color: '#FFA500' },
    { id: 'Parking', name: '🅿️ Parking', color: '#4682B4' },
    { id: 'Tips', name: '💰 Tips', color: '#32CD32' },
    { id: 'Misc', name: '🔧 Misc', color: '#708090' },
    { id: 'Phone', name: '📱 Phone', color: '#9370DB' },
    { id: 'Water', name: '💧 Water', color: '#00CED1' }
  ];

  // Load on mount, and reload every time this screen comes back into focus
  // (e.g. after adding a transaction on Dashboard and navigating back here)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadTransactions();
    });
    return unsubscribe;
  }, [navigation]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      
      let userId = getUserId();
      const phone = route?.params?.phoneNumber;

      // If userId wasn't directly passed, resolve via phone number
      if (!userId && phone) {
        try {
          const usersQuery = query(
            collection(db, 'users'),
            where('phoneNumber', '==', phone)
          );
          const userSnapshot = await getDocs(usersQuery);
          if (!userSnapshot.empty) {
            userId = userSnapshot.docs[0].data()?.uid || userSnapshot.docs[0].id;
          }
        } catch (resolveErr) {
          console.warn('AllTransactionsScreen: Failed to resolve userId by phone:', resolveErr);
        }
      }
      
      console.log('AllTransactionsScreen: Loading transactions for user ID:', userId);
      
      if (!userId) {
        console.error('AllTransactionsScreen: No user ID available');
        Alert.alert(
          'Authentication Error', 
          'User not authenticated. Please log in again.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Go to Login', 
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
        return;
      }

      console.log('AllTransactionsScreen: Querying transactions for user:', userId);
      // Query transactions by userId without requiring composite index, sort in memory
      const transactionsQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', userId)
      );
      const transactionSnapshot = await getDocs(transactionsQuery);
      const transactionsList = [];
      transactionSnapshot.forEach(doc => {
        transactionsList.push({ id: doc.id, ...doc.data() });
      });

      // Sort client-side (newest first)
      transactionsList.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
      
      console.log('AllTransactionsScreen: Loaded', transactionsList.length, 'transactions');
      setTransactions(transactionsList);
    } catch (error) {
      console.error('Error loading transactions:', error);
      Alert.alert('Error', 'Failed to load transactions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  const deleteTransaction = async (transactionId) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'transactions', transactionId));
              await loadTransactions();
              Alert.alert('Success', 'Transaction deleted successfully');
            } catch (error) {
              console.error('Error deleting transaction:', error);
              Alert.alert('Error', 'Failed to delete transaction');
            }
          }
        }
      ]
    );
  };

  // Helper to determine if an expense qualifies as a micro expense
  const isMicroExpense = (t) => {
    if (t.type !== 'expense') return false;
    if (t.isMicro === true) return true;
    if (microCategories.some(cat => cat.id === t.category)) return true;
    const amt = parseFloat(t.amount || 0);
    // Any expense <= 500 NPR is considered a micro-expense
    return amt > 0 && amt <= 500;
  };

  const getFilteredTransactions = () => {
    if (filter === 'all') return transactions;
    if (filter === 'micro') {
      return transactions.filter(isMicroExpense);
    }
    return transactions.filter(t => t.type === filter);
  };

  const getTotalByType = (type) => {
    return transactions
      .filter(t => t.type === type)
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  };

  const getMicroExpensesTotal = () => {
    return transactions
      .filter(isMicroExpense)
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  };

  const getCategoryIcon = (category) => {
    if (category === 'Transfer') return '💸';
    if (category === 'Income') return '💰';
    const categoryData = categories.find(c => c.id === category);
    if (categoryData) return categoryData.name.split(' ')[0];
    
    const microCategoryData = microCategories.find(c => c.id === category);
    return microCategoryData ? microCategoryData.name.split(' ')[0] : '📦';
  };

  const getCategoryColor = (category) => {
    if (category === 'Transfer') return '#6366F1';
    if (category === 'Income') return '#10B981';
    const categoryData = categories.find(c => c.id === category);
    if (categoryData) return categoryData.color;
    
    const microCategoryData = microCategories.find(c => c.id === category);
    return microCategoryData ? microCategoryData.color : '#B8B8B8';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#667eea" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('allTransactions')}</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterTabText, filter === 'all' && styles.filterTabTextActive]}>
            {t('all')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'income' && styles.filterTabActive]}
          onPress={() => setFilter('income')}
        >
          <Text style={[styles.filterTabText, filter === 'income' && styles.filterTabTextActive]}>
            {t('income')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'expense' && styles.filterTabActive]}
          onPress={() => setFilter('expense')}
        >
          <Text style={[styles.filterTabText, filter === 'expense' && styles.filterTabTextActive]}>
            {t('expenses')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'micro' && styles.filterTabActive]}
          onPress={() => setFilter('micro')}
        >
          <Text style={[styles.filterTabText, filter === 'micro' && styles.filterTabTextActive]}>
            {t('micro')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        {(() => {
          const filtered = getFilteredTransactions();
          const microTotal = getMicroExpensesTotal();
          const microAvg = filtered.length > 0 ? (microTotal / filtered.length).toFixed(2) : '0.00';
          return (
            <>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>
                  {filter === 'micro' ? t('microTotal') : t('totalIncome')}
                </Text>
                <Text style={[
                  styles.summaryValue,
                  filter === 'micro' ? styles.summaryValueNegative : styles.summaryValuePositive
                ]}>
                  {filter === 'micro' ? '-रू' : '+रू'}
                  {(filter === 'micro' ? microTotal : getTotalByType('income')).toFixed(2)}
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>
                  {filter === 'micro' ? t('noOfItems') : t('totalExpenses')}
                </Text>
                <Text style={[
                  styles.summaryValue,
                  filter === 'micro' ? styles.summaryValue : styles.summaryValueNegative
                ]}>
                  {filter === 'micro'
                    ? `${filtered.length} items`
                    : '-रू' + getTotalByType('expense').toFixed(2)
                  }
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>
                  {filter === 'micro' ? t('avgPerItem') : t('netBalance')}
                </Text>
                <Text style={[
                  styles.summaryValue,
                  filter === 'micro'
                    ? styles.summaryValue
                    : (getTotalByType('income') - getTotalByType('expense') >= 0
                        ? styles.summaryValuePositive
                        : styles.summaryValueNegative)
                ]}>
                  {filter === 'micro'
                    ? `रू${microAvg}`
                    : 'रू' + (getTotalByType('income') - getTotalByType('expense')).toFixed(2)
                  }
                </Text>
              </View>
            </>
          );
        })()}
      </View>

      {/* Transactions List */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#667eea" />
            <Text style={styles.loadingText}>Loading transactions...</Text>
          </View>
        ) : getFilteredTransactions().length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color="#E5E7EB" />
            <Text style={styles.emptyStateText}>No transactions found</Text>
            <Text style={styles.emptyStateSubtext}>
              {filter === 'all'
                ? 'Start adding transactions to see them here'
                : filter === 'micro'
                ? 'No micro expenses yet (Coffee, Snacks, Parking, etc.)'
                : `No ${filter} transactions found`}
            </Text>
          </View>
        ) : (
          getFilteredTransactions().map((transaction) => (
            <TouchableOpacity 
              key={transaction.id} 
              style={styles.transactionCard}
              onPress={() => navigation.navigate('TransactionDetails', { 
                transactionId: transaction.id,
                transactionData: transaction
              })}
            >
              <View style={styles.transactionLeft}>
                <View style={[
                  styles.transactionIcon,
                  { backgroundColor: getCategoryColor(transaction.category) + '20' }
                ]}>
                  <Text style={styles.transactionIconText}>
                    {getCategoryIcon(transaction.category)}
                  </Text>
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionDescription}>
                    {transaction.description}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {formatDate(transaction.date)}
                  </Text>
                  <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(transaction.category) + '20' }]}>
                    <Text style={[styles.categoryBadgeText, { color: getCategoryColor(transaction.category) }]}>
                      {getCategoryIcon(transaction.category)} {transaction.category || 'Other'}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.transactionRight}>
                <Text style={[
                  styles.transactionAmount,
                  transaction.type === 'income' ? styles.incomeAmount : styles.expenseAmount
                ]}>
                  {transaction.type === 'income' ? '+' : '-'}रू{parseFloat(transaction.amount).toFixed(2)}
                </Text>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteTransaction(transaction.id)}
                >
                  <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerRight: {
    width: 40,
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  filterTabActive: {
    backgroundColor: '#667eea',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  summaryValuePositive: {
    color: '#10B981',
  },
  summaryValueNegative: {
    color: '#EF4444',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  transactionCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transactionLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'center',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionIconText: {
    fontSize: 16,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 2,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  transactionRight: {
    alignItems: 'center',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  incomeAmount: {
    color: '#10B981',
  },
  expenseAmount: {
    color: '#EF4444',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AllTransactionsScreen;
