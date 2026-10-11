import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import useLanguage from '../hooks/useLanguage';
import { useTheme } from '../contexts/ThemeContext';

const TransactionDetailsScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const { colors, isDarkMode, isDark = isDarkMode } = useTheme();
  const styles = getStyles(colors, isDark);

  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactionDetails();
  }, []);

  const loadTransactionDetails = async () => {
    try {
      setLoading(true);
      const { transactionId } = route.params;
      if (!transactionId) {
        Alert.alert('Error', 'Transaction ID not provided');
        navigation.goBack();
        return;
      }
      const { transactionData } = route.params;
      setTransaction(transactionData);
    } catch (error) {
      console.error('Error loading transaction details:', error);
      Alert.alert('Error', 'Failed to load transaction details');
    } finally {
      setLoading(false);
    }
  };

  const shareTransaction = async () => {
    if (!transaction) return;
    const message = `
Transaction Details:
Type: ${transaction.type === 'income' ? 'Income' : 'Expense'}
Amount: Rs.${parseFloat(transaction.amount).toFixed(2)}
Description: ${transaction.description}
Category: ${transaction.category}
Date: ${new Date(transaction.date).toLocaleDateString()}
${transaction.paymentMethod ? `Payment Method: ${transaction.paymentMethod}` : ''}
${transaction.phoneNumber ? `Phone: ${transaction.phoneNumber}` : ''}
${transaction.bankName ? `Bank: ${transaction.bankName}` : ''}
    `.trim();
    try {
      await Share.share({ message, title: 'Transaction Details' });
    } catch (error) {
      console.error('Error sharing transaction:', error);
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Food': '🍔', 'Transport': '🚗', 'Shopping': '🛍️',
      'Entertainment': '🎬', 'Bills': '📄', 'Health': '🏥',
      'Other': '📦', 'Income': '💰', 'Transfer': '💸',
      'Coffee': '☕', 'Snacks': '🍪', 'Parking': '🅿️',
      'Tips': '💰', 'Misc': '🔧', 'Phone': '📱', 'Water': '💧',
    };
    return icons[category] || '📦';
  };

  const getCategoryColor = (category) => {
    const catColors = {
      'Food': '#FF6B6B', 'Transport': '#4ECDC4', 'Shopping': '#45B7D1',
      'Entertainment': '#96CEB4', 'Bills': '#FFEAA7', 'Health': '#DDA0DD',
      'Other': '#B8B8B8', 'Income': '#10B981', 'Transfer': '#6366F1',
      'Coffee': '#8B4513', 'Snacks': '#FFA500', 'Parking': '#4682B4',
      'Tips': '#32CD32', 'Misc': '#708090', 'Phone': '#9370DB', 'Water': '#00CED1',
    };
    return catColors[category] || '#B8B8B8';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading transaction details...</Text>
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
        <Text style={styles.errorText}>Transaction not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isIncome = transaction.type === 'income';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={isDark ? '#A5B4FC' : '#667eea'} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('transactionDetails')}</Text>
        <TouchableOpacity style={styles.headerButton} onPress={shareTransaction}>
          <Ionicons name="share-outline" size={24} color={isDark ? '#A5B4FC' : '#667eea'} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Transaction Type Card */}
        <View style={styles.typeCard}>
          <View style={[styles.typeIcon, { backgroundColor: getCategoryColor(transaction.category) + '25' }]}>
            <Text style={styles.typeIconText}>{getCategoryIcon(transaction.category)}</Text>
          </View>
          <View style={styles.typeInfo}>
            <Text style={styles.typeLabel}>
              {isIncome ? t('income') : t('expenses')}
            </Text>
            <Text style={[styles.amount, isIncome ? styles.incomeAmount : styles.expenseAmount]}>
              {isIncome ? '+' : '-'}Rs.{Math.abs(parseFloat(transaction.amount || 0)).toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Details Card */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>{t('transactionDetails')}</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('description')}</Text>
            <Text style={styles.detailValue}>{transaction.description}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('category')}</Text>
            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(transaction.category) + '20' }]}>
              <Text style={[styles.categoryText, { color: getCategoryColor(transaction.category) }]}>
                {getCategoryIcon(transaction.category)} {transaction.category}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('date')}</Text>
            <Text style={styles.detailValue}>
              {new Date(transaction.date).toLocaleDateString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
              })}
            </Text>
          </View>

          <View style={[styles.detailRow, styles.detailRowLast]}>
            <Text style={styles.detailLabel}>{t('time')}</Text>
            <Text style={styles.detailValue}>
              {new Date(transaction.date).toLocaleTimeString('en-US', {
                hour: '2-digit', minute: '2-digit'
              })}
            </Text>
          </View>
        </View>

        {/* Payment Method Details */}
        {transaction.paymentMethod && (
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>{t('paymentMethod')}</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t('method')}</Text>
              <Text style={styles.detailValue}>{transaction.paymentMethod}</Text>
            </View>

            {transaction.phoneNumber && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('phoneNumber')}</Text>
                <Text style={styles.detailValue}>{transaction.phoneNumber}</Text>
              </View>
            )}

            {transaction.bankName && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('bankName')}</Text>
                <Text style={styles.detailValue}>{transaction.bankName}</Text>
              </View>
            )}

            {transaction.bankNumber && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('accountNumber')}</Text>
                <Text style={styles.detailValue}>{transaction.bankNumber}</Text>
              </View>
            )}

            {transaction.accountName && (
              <View style={[styles.detailRow, styles.detailRowLast]}>
                <Text style={styles.detailLabel}>{t('accountName')}</Text>
                <Text style={styles.detailValue}>{transaction.accountName}</Text>
              </View>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => {
              Alert.alert(
                'Delete Transaction',
                'Are you sure you want to delete this transaction?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      navigation.navigate('AllTransactions', {
                        deleteTransactionId: transaction.id
                      });
                    }
                  }
                ]
              );
            }}
          >
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
            <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Delete Transaction</Text>
          </TouchableOpacity>
        </View>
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
  headerButton: {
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.08,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  typeIconText: {
    fontSize: 24,
  },
  typeInfo: {
    flex: 1,
  },
  typeLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  amount: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  incomeAmount: {
    color: '#10B981',
  },
  expenseAmount: {
    color: '#EF4444',
  },
  detailsCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.08,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
    letterSpacing: 0.2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    flex: 2,
    textAlign: 'right',
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsContainer: {
    marginBottom: 40,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  deleteButton: {
    backgroundColor: isDark ? '#2D1515' : '#FFF5F5',
    borderColor: isDark ? '#5C2020' : '#FECACA',
  },
  deleteButtonText: {
    color: '#EF4444',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    backgroundColor: colors.background,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TransactionDetailsScreen;
