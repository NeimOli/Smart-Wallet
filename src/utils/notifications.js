import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NotificationService {
  constructor() {
    this.isSupported = false;
    this.permission = 'undetermined';
    this.fcmToken = null;
    this.init();
  }

  async init() {
    try {
      // Configure notifications for Android
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });

          await Notifications.setNotificationChannelAsync('transactions', {
            name: 'Transactions',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });

          await Notifications.setNotificationChannelAsync('budget', {
            name: 'Budget Alerts',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        } catch (channelErr) {
          console.warn('Android notification channel setup skipped:', channelErr?.message);
        }

        this.isSupported = true;
      } else if (Platform.OS === 'ios') {
        this.isSupported = true;
      } else {
        // Web fallback
        if (typeof window !== 'undefined' && 'Notification' in window) {
          this.isSupported = true;
        } else {
          this.isSupported = false;
        }
      }

      // Check stored permission
      const storedPermission = await AsyncStorage.getItem('notificationPermission');
      if (storedPermission) {
        this.permission = storedPermission;
      } else {
        await this.checkPermission();
      }

    } catch (error) {
      console.error('Error initializing notifications:', error);
      this.isSupported = false;
    }
  }

  async requestPermission() {
    if (!this.isSupported) {
      return false;
    }

    try {
      if (Platform.OS !== 'web') {
        // Use Expo Notifications for mobile
        const { status } = await Notifications.requestPermissionsAsync();
        
        if (status === 'granted') {
          this.permission = 'granted';
          await AsyncStorage.setItem('notificationPermission', 'granted');
          
          // Get push token for mobile
          const token = await Notifications.getExpoPushTokenAsync();
          if (token) {
            this.fcmToken = token.data;
            await AsyncStorage.setItem('fcmToken', token.data);
          }
          
          return true;
        } else {
          this.permission = 'denied';
          await AsyncStorage.setItem('notificationPermission', 'denied');
          return false;
        }
      } else {
        // Web fallback
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          this.permission = permission;
          await AsyncStorage.setItem('notificationPermission', permission);
          return permission === 'granted';
        }
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async checkPermission() {
    if (!this.isSupported) {
      return 'unsupported';
    }

    try {
      if (Platform.OS !== 'web') {
        const { status } = await Notifications.getPermissionsAsync();
        this.permission = status;
        return status;
      } else {
        // Web fallback
        const storedPermission = await AsyncStorage.getItem('notificationPermission');
        if (storedPermission) {
          this.permission = storedPermission;
          return storedPermission;
        }
        
        if ('Notification' in window) {
          this.permission = Notification.permission;
          return Notification.permission;
        }
        
        return 'unsupported';
      }
    } catch (error) {
      console.error('Error checking notification permission:', error);
      return 'error';
    }
  }

  async showNotification(title, body, options = {}) {
    if (!this.isSupported || this.permission !== 'granted') {
      console.log('Notifications not supported or not granted');
      return false;
    }

    try {
      if (Platform.OS !== 'web') {
        // Use Expo Notifications for mobile
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data: options.data || {},
            sound: 'default',
            priority: Notifications.AndroidNotificationPriority.HIGH,
          },
          trigger: null, // Show immediately
        });
        return true;
      } else {
        // Web fallback
        const notification = new Notification(title, {
          body,
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💰</text></svg>',
          badge: '1',
          tag: 'smart-wallet',
          requireInteraction: false,
          ...options
        });

        // Auto-close after 5 seconds
        setTimeout(() => {
          notification.close();
        }, 5000);

        return true;
      }
    } catch (error) {
      console.error('Error showing notification:', error);
      return false;
    }
  }

  showTransactionNotification(type, amount, description) {
    const title = type === 'credit' ? 'Money Added!' : 'Expense Added';
    const body = `${description}: Rs.${amount.toFixed(2)}`;
    const icon = type === 'credit' ? '💰' : '💸';

    return this.showNotification(title, body, {
      data: {
        type: 'transaction',
        amount,
        description,
        transactionType: type,
        icon
      }
    });
  }

  showBudgetAlert(category, spent, budget) {
    const title = 'Budget Alert!';
    const body = `${category}: Rs.${spent.toFixed(2)} of Rs.${budget.toFixed(2)} spent`;
    const percentage = (spent / budget) * 100;

    return this.showNotification(title, body, {
      data: {
        type: 'budget',
        category,
        spent,
        budget,
        percentage
      }
    });
  }

  showPaymentSuccess(amount, method) {
    const title = 'Payment Successful!';
    const body = `Rs.${amount.toFixed(2)} added via ${method}`;

    return this.showNotification(title, body, {
      data: {
        type: 'payment',
        amount,
        method
      }
    });
  }

  showSpendingAlert(totalSpending) {
    const title = '⚠️ Spending Alert!';
    const body = `You've spent Rs.${totalSpending.toFixed(2)} in the last 2 weeks! This exceeds your 5,000 limit.`;

    return this.showNotification(title, body, {
      data: {
        type: 'spending_alert',
        totalSpending,
        period: '2_weeks',
        limit: 5000
      }
    });
  }



  async isEnabled() {
    await this.checkPermission();
    return this.isSupported && this.permission === 'granted';
  }

  getStatus() {
    return {
      supported: this.isSupported,
      permission: this.permission,
      fcmToken: this.fcmToken
    };
  }

  getFCMToken() {
    return this.fcmToken;
  }
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;
