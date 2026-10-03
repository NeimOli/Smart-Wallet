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
  const [filter, setFilter] = useState(route?.params?.initialFilter || route?.params?.filter || 'all'); // all, income, expense, micro
  const [selectedMicroRange, setSelectedMicroRange] = useState(route?.params?.microRange || 'all');

  // Micro expense price range categories (up to 1,000 Rs)
  const MICRO_PRICE_RANGES = [
    { id: 'all', label: 'All', fullLabel: 'All (≤ रू1,000)', min: 0, max: 1000, icon: '✨' },
    { id: '5_20', label: 'रू5 - रू20', fullLabel: 'रू5 to रू20', min: 0, max: 20, icon: '🪙' },
    { id: '20_50', label: 'रू20 - रू50', fullLabel: 'रू20 to रू50', min: 20, max: 50, icon: '☕' },
    { id: '50_100', label: 'रू50 - रू100', fullLabel: 'रू50 to रू100', min: 50, max: 100, icon: '🍪' },
    { id: '100_200', label: 'रू100 - रू200', fullLabel: 'रू100 to रू200', min: 100, max: 200, icon: '🥪' },
    { id: '200_500', label: 'रू200 - रू500', fullLabel: 'रू200 to रू500', min: 200, max: 500, icon: '🍔' },
    { id: '500_1000', label: 'रू500 - रू1,000', fullLabel: 'रू500 to रू1,000', min: 500, max: 1000, icon: '🍽️' },
  ];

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
      if (route?.params?.initialFilter) {
        setFilter(route.params.initialFilter);
      }
      if (route?.params?.microRange) {
        setSelectedMicroRange(route.params.microRange);
      }
    });
    return unsubscribe;
  }, [navigation, route?.params]);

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

  // Helper to determine if an expense qualifies as a micro expense (up to 1,000 NPR)
  const isMicroExpense = (t) => {
    if (t.type !== 'expense') return false;
    const amt = parseFloat(t.amount || 0);
    // Any expense <= 1000 NPR is considered a micro-expense
    if (amt > 0 && amt <= 1000) return true;
    if (t.isMicro === true && amt <= 1000) return true;
    if (microCategories.some(cat => cat.id === t.category) && amt <= 1000) return true;
    return false;
  };

  // Helper to check if an expense matches a specific micro range
  const matchesMicroRange = (t, rangeId) => {
    if (!isMicroExpense(t)) return false;
    if (rangeId === 'all') return true;
    const range = MICRO_PRICE_RANGES.find(r => r.id === rangeId);
    if (!range) return true;
    const amt = parseFloat(t.amount || 0);
    return amt >= range.min && amt <= range.max;
  };

  // Count how many transactions fall into a micro price range
  const getMicroCategoryCount = (rangeId) => {
    return transactions.filter(t => matchesMicroRange(t, rangeId)).length;
  };

  // Helper to determine badge color and label for an amount
  const getMicroRangeForAmount = (amount) => {
    const amt = parseFloat(amount || 0);
    if (amt <= 0 || amt > 1000) return null;
    if (amt <= 20) return { label: 'रू5 - रू20', color: '#059669', bg: '#D1FAE5' };
    if (amt <= 50) return { label: 'रू20 - रू50', color: '#2563EB', bg: '#DBEAFE' };
    if (amt <= 100) return { label: 'रू50 - रू100', color: '#D97706', bg: '#FEF3C7' };
    if (amt <= 200) return { label: 'रू100 - रू200', color: '#7C3AED', bg: '#EDE9FE' };
    if (amt <= 500) return { label: 'रू200 - रू500', color: '#DB2777', bg: '#FCE7F3' };
    return { label: 'रू500 - रू1,000', color: '#4F46E5', bg: '#E0E7FF' };
  };

  const getFilteredTransactions = () => {
    if (filter === 'all') return transactions;
    if (filter === 'micro') {
      return transactions.filter(t => matchesMicroRange(t, selectedMicroRange));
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
      .filter(t => matchesMicroRange(t, selectedMicroRange))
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

      {/* Micro Expense Price Range Categories (Only when Micro tab is active) */}
      {filter === 'micro' && (
        <View style={styles.microCategorySection}>
          <View style={styles.microCategoryHeader}>
            <View style={styles.microHeaderTitleWrap}>
              <Text style={styles.microCategoryTitle}>
                🏷️ {t('micro')} Categories (Up to रू1,000)
              </Text>
              <Text style={styles.microCategorySubtitle}>
                Select a price tier to filter expenses
              </Text>
            </View>
            {selectedMicroRange !== 'all' && (
              <TouchableOpacity
                style={styles.showAllPill}
                onPress={() => setSelectedMicroRange('all')}
              >
                <Text style={styles.showAllPillText}>Show All</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.microCategoryScroll}
          >
            {MICRO_PRICE_RANGES.map((range) => {
              const count = getMicroCategoryCount(range.id);
              const isSelected = selectedMicroRange === range.id;
              return (
                <TouchableOpacity
                  key={range.id}
                  style={[
                    styles.microRangeChip,
                    isSelected && styles.microRangeChipSelected
                  ]}
                  onPress={() => setSelectedMicroRange(prev => prev === range.id ? 'all' : range.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.microRangeIcon}>{range.icon}</Text>
                  <Text
                    style={[
                      styles.microRangeText,
                      isSelected && styles.microRangeTextSelected
                    ]}
                  >
                    {range.label}
                  </Text>
                  <View
                    style={[
                      styles.microRangeCountBadge,
                      isSelected && styles.microRangeCountBadgeSelected
                    ]}
                  >
                    <Text
                      style={[
                        styles.microRangeCountText,
                        isSelected && styles.microRangeCountTextSelected
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        {(() => {
          const filtered = getFilteredTransactions();
          const allMicroExpenses = transactions.filter(isMicroExpense);
          const currentMicroList = filter === 'micro' ? filtered : allMicroExpenses;
          const currentMicroTotal = currentMicroList.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
          const microAvg = currentMicroList.length > 0 ? (currentMicroTotal / currentMicroList.length).toFixed(2) : '0.00';
          const selectedRangeObj = MICRO_PRICE_RANGES.find(r => r.id === selectedMicroRange);
          const rangeLabel = filter === 'micro' && selectedMicroRange !== 'all' ? ` (${selectedRangeObj?.label})` : '';

          return (
            <>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel} numberOfLines={1}>
                  {filter === 'micro' ? `${t('microTotal')}${rangeLabel}` : t('totalIncome')}
                </Text>
                <Text style={[
                  styles.summaryValue,
                  filter === 'micro' ? styles.summaryValueNegative : styles.summaryValuePositive
                ]}>
                  {filter === 'micro' ? '-रू' : '+रू'}
                  {(filter === 'micro' ? currentMicroTotal : getTotalByType('income')).toFixed(2)}
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel} numberOfLines={1}>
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
                <Text style={styles.summaryLabel} numberOfLines={1}>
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
            <Text style={styles.emptyStateText}>
              {filter === 'micro' && selectedMicroRange !== 'all'
                ? `No expenses in ${MICRO_PRICE_RANGES.find(r => r.id === selectedMicroRange)?.label}`
                : 'No transactions found'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {filter === 'all'
                ? 'Start adding transactions to see them here'
                : filter === 'micro'
                ? (selectedMicroRange !== 'all'
                    ? `You don't have any micro expenses in the ${MICRO_PRICE_RANGES.find(r => r.id === selectedMicroRange)?.label} price category yet.`
                    : 'No micro expenses recorded yet (Coffee, Snacks, Parking, up to रू1,000).')
                : `No ${filter} transactions found`}
            </Text>
            {filter === 'micro' && selectedMicroRange !== 'all' && (
              <TouchableOpacity
                style={styles.resetFilterButton}
                onPress={() => setSelectedMicroRange('all')}
              >
                <Ionicons name="refresh-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.resetFilterButtonText}>Show All Micro Expenses</Text>
              </TouchableOpacity>
            )}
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
                  <View style={styles.badgesRow}>
                    <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(transaction.category) + '20' }]}>
                      <Text style={[styles.categoryBadgeText, { color: getCategoryColor(transaction.category) }]}>
                        {getCategoryIcon(transaction.category)} {transaction.category || 'Other'}
                      </Text>
                    </View>
                    {isMicroExpense(transaction) && (() => {
                      const rangeBadge = getMicroRangeForAmount(transaction.amount);
                      if (!rangeBadge) return null;
                      return (
                        <View style={[styles.rangeBadge, { backgroundColor: rangeBadge.bg }]}>
                          <Text style={[styles.rangeBadgeText, { color: rangeBadge.color }]}>
                            {rangeBadge.label}
                          </Text>
                        </View>
                      );
                    })()}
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
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rangeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rangeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  microCategorySection: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#EEF2FF',
  },
  microCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  microHeaderTitleWrap: {
    flex: 1,
  },
  microCategoryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  microCategorySubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  showAllPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
  },
  showAllPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4F46E5',
  },
  microCategoryScroll: {
    gap: 8,
    paddingRight: 8,
  },
  microRangeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  microRangeChipSelected: {
    backgroundColor: '#667eea',
    borderColor: '#5a67d8',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  microRangeIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  microRangeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    marginRight: 6,
  },
  microRangeTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  microRangeCountBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  microRangeCountBadgeSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  microRangeCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  microRangeCountTextSelected: {
    color: '#FFFFFF',
  },
  resetFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: '#667eea',
    borderRadius: 20,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  resetFilterButtonText: {
    color: '#fff',
    fontSize: 13,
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
