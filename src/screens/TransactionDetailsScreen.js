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

const TransactionDetailsScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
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

      // For now, we'll get the transaction from the route params
      // In a real app, you might want to fetch from Firestore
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
Amount: रू${parseFloat(transaction.amount).toFixed(2)}
Description: ${transaction.description}
Category: ${transaction.category}
Date: ${new Date(transaction.date).toLocaleDateString()}
${transaction.paymentMethod ? `Payment Method: ${transaction.paymentMethod}` : ''}
${transaction.phoneNumber ? `Phone: ${transaction.phoneNumber}` : ''}
${transaction.bankName ? `Bank: ${transaction.bankName}` : ''}
    `.trim();

    try {
      await Share.share({
        message,
        title: 'Transaction Details'
      });
    } catch (error) {
      console.error('Error sharing transaction:', error);
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Food': '🍔',
      'Transport': '🚗',
      'Shopping': '🛍️',
      'Entertainment': '🎬',
      'Bills': '📄',
      'Health': '🏥',
      'Other': '📦',
      'Income': '💰',
      'Transfer': '💸',
      // Micro categories
      'Coffee': '☕',
      'Snacks': '🍪',
      'Parking': '🅿️',
      'Tips': '💰',
      'Misc': '🔧',
      'Phone': '📱',
      'Water': '💧',
    };
    return icons[category] || '📦';
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Food': '#FF6B6B',
      'Transport': '#4ECDC4',
      'Shopping': '#45B7D1',
      'Entertainment': '#96CEB4',
      'Bills': '#FFEAA7',
      'Health': '#DDA0DD',
      'Other': '#B8B8B8',
      'Income': '#10B981',
      'Transfer': '#6366F1',
      // Micro categories
      'Coffee': '#8B4513',
      'Snacks': '#FFA500',
      'Parking': '#4682B4',
      'Tips': '#32CD32',
      'Misc': '#708090',
      'Phone': '#9370DB',
      'Water': '#00CED1',
    };
    return colors[category] || '#B8B8B8';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('transactionDetails')}</Text>
        <TouchableOpacity style={styles.headerButton} onPress={shareTransaction}>
          <Ionicons name="share-outline" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Transaction Type Card */}
        <View style={styles.typeCard}>
          <View style={[
            styles.typeIcon,
            { backgroundColor: getCategoryColor(transaction.category) + '20' }
          ]}>
            <Text style={styles.typeIconText}>
              {getCategoryIcon(transaction.category)}
            </Text>
          </View>
          <View style={styles.typeInfo}>
            <Text style={styles.typeLabel}>
              {transaction.type === 'income' ? t('income') : t('expenses')}
            </Text>
            <Text style={[
              styles.amount,
              transaction.type === 'income' ? styles.incomeAmount : styles.expenseAmount
            ]}>
              {transaction.type === 'income' ? '+' : '-'}रू{parseFloat(transaction.amount).toFixed(2)}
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
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
                {getCategoryIcon(transaction.category)} {transaction.category}
              </Text>
            </View>
          </View>

          {transaction.type === 'expense' && parseFloat(transaction.amount || 0) <= 1000 && (() => {
            const amt = parseFloat(transaction.amount || 0);
            let range = 'रू500 - रू1,000';
            if (amt <= 20) range = 'रू5 - रू20';
            else if (amt <= 50) range = 'रू20 - रू50';
            else if (amt <= 100) range = 'रू50 - रू100';
            else if (amt <= 200) range = 'रू100 - रू200';
            else if (amt <= 500) range = 'रू200 - रू500';
            return (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('micro')} Category</Text>
                <View style={[styles.categoryBadge, { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE' }]}>
                  <Text style={[styles.categoryText, { color: '#4F46E5', fontWeight: '700' }]}>
                    🏷️ {range}
                  </Text>
                </View>
              </View>
            );
          })()}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('date')}</Text>
            <Text style={styles.detailValue}>
              {new Date(transaction.date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('time')}</Text>
            <Text style={styles.detailValue}>
              {new Date(transaction.date).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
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
              <View style={styles.detailRow}>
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
                      // Navigate back to AllTransactions with delete instruction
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
  headerButton: {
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
    fontSize: 16,
    color: '#64748B',
    marginBottom: 4,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
  },
  incomeAmount: {
    color: '#10B981',
  },
  expenseAmount: {
    color: '#EF4444',
  },
  detailsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 2,
    textAlign: 'right',
  },
  categoryBadge: {
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#667eea',
  },
  actionsContainer: {
    marginBottom: 40,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  actionButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#667eea',
    marginLeft: 8,
  },
  deleteButton: {
    backgroundColor: '#FFF5F5',
  },
  deleteButtonText: {
    color: '#EF4444',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default TransactionDetailsScreen;
