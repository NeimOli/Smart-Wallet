import { Ionicons } from '@expo/vector-icons';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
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
import { useTheme } from '../contexts/ThemeContext';

const AllTransactionsScreen = ({ navigation, route }) => {
  const { colors, isDarkMode, isDark = isDarkMode } = useTheme();
  const styles = getStyles(colors, isDark);
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState(route?.params?.initialFilter || route?.params?.filter || 'all'); // all, income, expense
  const [rangeFilter, setRangeFilter] = useState(null); // null = show all expense amounts

  const expenseRanges = [
    { label: 'Rs.5–50',    min: 5,    max: 50 },
    { label: 'Rs.50–100',  min: 50,   max: 100 },
    { label: 'Rs.100–500', min: 100,  max: 500 },
    { label: 'Rs.500–1K',  min: 500,  max: 1000 },
    { label: 'Rs.1K–5K',   min: 1000, max: 5000 },
    { label: 'Rs.5K–10K',  min: 5000, max: 10000 },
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
    { id: 'Coffee', name: '☕ Coffee', color: '#8B4513' },
    { id: 'Snacks', name: '🍪 Snacks', color: '#FFA500' },
    { id: 'Parking', name: '🅿️ Parking', color: '#4682B4' },
    { id: 'Tips', name: '💰 Tips', color: '#32CD32' },
    { id: 'Misc', name: '🔧 Misc', color: '#708090' },
    { id: 'Phone', name: '📱 Phone', color: '#9370DB' },
    { id: 'Water', name: '💧 Water', color: '#00CED1' },
    { id: 'Other', name: '📦 Other', color: '#B8B8B8' }
  ];

  // Load on mount, and reload every time this screen comes back into focus
  // (e.g. after adding a transaction on Dashboard and navigating back here)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadTransactions();
      if (route?.params?.initialFilter) {
        setFilter(route.params.initialFilter);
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

  const getFilteredTransactions = () => {
    if (filter === 'all') return transactions;
    const byType = transactions.filter(t => t.type === filter);
    if (filter === 'expense' && rangeFilter) {
      return byType.filter(t => {
        const amt = parseFloat(t.amount || 0);
        return amt >= rangeFilter.min && amt < rangeFilter.max;
      });
    }
    return byType;
  };

  const getRangeForAmount = (amount) => {
    const amt = parseFloat(amount || 0);
    return expenseRanges.find(r => amt >= r.min && amt < r.max);
  };

  const getTotalByType = (type) => {
    return transactions
      .filter(t => t.type === type)
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  };

  const getCategoryIcon = (category) => {
    if (category === 'Transfer') return '💸';
    if (category === 'Income') return '💰';
    const categoryData = categories.find(c => c.id === category);
    return categoryData ? categoryData.name.split(' ')[0] : '📦';
  };

  const getCategoryColor = (category) => {
    if (category === 'Transfer') return '#6366F1';
    if (category === 'Income') return '#10B981';
    const categoryData = categories.find(c => c.id === category);
    return categoryData ? categoryData.color : '#B8B8B8';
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
          <Ionicons name="arrow-back" size={24} color={isDark ? '#A5B4FC' : '#667eea'} />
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
          onPress={() => { setFilter('expense'); setRangeFilter(null); }}
        >
          <Text style={[styles.filterTabText, filter === 'expense' && styles.filterTabTextActive]}>
            Expenses
          </Text>
        </TouchableOpacity>
      </View>

      {/* Expense Range Chips — only visible on 'Expenses' tab */}
      {filter === 'expense' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.rangeScrollView}
          contentContainerStyle={styles.rangeScrollContent}
        >
          <TouchableOpacity
            style={[styles.rangeChip, !rangeFilter && styles.rangeChipActive]}
            onPress={() => setRangeFilter(null)}
          >
            <Text style={[styles.rangeChipText, !rangeFilter && styles.rangeChipTextActive]}>All</Text>
          </TouchableOpacity>
          {expenseRanges.map((r) => (
            <TouchableOpacity
              key={r.label}
              style={[
                styles.rangeChip,
                rangeFilter?.label === r.label && styles.rangeChipActive
              ]}
              onPress={() => setRangeFilter(rangeFilter?.label === r.label ? null : r)}
            >
              <Text style={[
                styles.rangeChipText,
                rangeFilter?.label === r.label && styles.rangeChipTextActive
              ]}>{r.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Summary Cards — only visible on 'All' tab */}
      {filter === 'all' && (
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            {/* Income column — tappable */}
            <TouchableOpacity
              style={styles.summaryCol}
              activeOpacity={0.7}
              onPress={() => setFilter('income')}
            >
              <View style={styles.summaryIconRow}>
                <View style={[styles.summaryDot, { backgroundColor: '#10B981' }]} />
                <Text style={styles.summaryLabel} numberOfLines={1}>{t('totalIncome')}</Text>
                <Ionicons name="chevron-forward" size={10} color="#10B981" />
              </View>
              <Text
                style={[styles.summaryValue, styles.summaryValuePositive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                +Rs.{getTotalByType('income').toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </TouchableOpacity>

            <View style={styles.summaryDivider} />

            {/* Expenses column — tappable */}
            <TouchableOpacity
              style={styles.summaryCol}
              activeOpacity={0.7}
              onPress={() => { setFilter('expense'); setRangeFilter(null); }}
            >
              <View style={styles.summaryIconRow}>
                <View style={[styles.summaryDot, { backgroundColor: '#EF4444' }]} />
                <Text style={styles.summaryLabel} numberOfLines={1}>Expenses</Text>
                <Ionicons name="chevron-forward" size={10} color="#EF4444" />
              </View>
              <Text
                style={[styles.summaryValue, styles.summaryValueNegative]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                -Rs.{getTotalByType('expense').toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </TouchableOpacity>

            <View style={styles.summaryDivider} />

            {/* Net Balance column */}
            <View style={styles.summaryCol}>
              <View style={styles.summaryIconRow}>
                <View style={[styles.summaryDot, {
                  backgroundColor: (getTotalByType('income') - getTotalByType('expense') >= 0)
                    ? '#6366F1' : '#F59E0B'
                }]} />
                <Text style={styles.summaryLabel} numberOfLines={1}>{t('netBalance')}</Text>
              </View>
              <Text
                style={[
                  styles.summaryValue,
                  (getTotalByType('income') - getTotalByType('expense') >= 0
                    ? styles.summaryValueNet
                    : styles.summaryValueNegative)
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                Rs.{(getTotalByType('income') - getTotalByType('expense')).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>
          </View>
        </View>
      )}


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
              No transactions found
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {filter === 'all'
                ? 'Start adding transactions to see them here'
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
                  <View style={styles.badgesRow}>
                    <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(transaction.category) + '20' }]}>
                      <Text style={[styles.categoryBadgeText, { color: getCategoryColor(transaction.category) }]}>
                        {getCategoryIcon(transaction.category)} {transaction.category || 'Other'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
              <View style={styles.transactionRight}>
                {(() => {
                  const isIncome = transaction.type?.toLowerCase() === 'income';
                  return (
                    <Text style={[
                      styles.transactionAmount,
                      isIncome ? styles.incomeAmount : styles.expenseAmount
                    ]}>
                      {isIncome ? '+' : '-'}Rs.{Math.abs(parseFloat(transaction.amount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  );
                })()}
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

const getStyles = (colors, isDark) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: colors.card,
    shadowColor: isDark ? '#000' : '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 5,
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: isDark ? '#272730' : '#F0F4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  headerRight: {
    width: 40,
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 10,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  filterTabActive: {
    backgroundColor: isDark ? '#4F46E5' : '#667eea',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  filterTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  summaryContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: isDark ? 0.3 : 0.1,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    gap: 6,
    minWidth: 0,
  },
  summaryIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  summaryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  summaryLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  summaryValue: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.text,
    textAlign: 'center',
    width: '100%',
  },
  summaryValuePositive: {
    color: '#10B981',
  },
  summaryValueNegative: {
    color: '#EF4444',
  },
  summaryValueNet: {
    color: isDark ? '#818CF8' : '#6366F1',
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
    color: colors.textSecondary,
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
    color: colors.text,
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  transactionCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.08,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.text,
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.textSecondary,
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
  transactionRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    color: colors.text,
  },
  incomeAmount: {
    color: '#10B981',
    fontWeight: '700',
  },
  expenseAmount: {
    color: '#EF4444',
    fontWeight: '700',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: isDark ? '#451A1A' : '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rangeScrollView: {
    maxHeight: 48,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  rangeScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 8,
  },
  rangeChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  rangeChipActive: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  rangeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  rangeChipTextActive: {
    color: '#fff',
  },
});

export default AllTransactionsScreen;
