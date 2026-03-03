import AsyncStorage from '@react-native-async-storage/async-storage';
import { sendNotification } from '../firebase/messaging';

class NotificationService {
  constructor() {
    this.isSupported = false;
    this.permission = 'undetermined';
    this.fcmToken = null;
    this.init();
  }

  async init() {
    // Check if running in browser and notifications are supported
    if (typeof window !== 'undefined' && 'Notification' in window) {
      this.isSupported = true;
      this.permission = Notification.permission;
      
      // Try to get stored FCM token
      const storedToken = await AsyncStorage.getItem('fcmToken');
      if (storedToken) {
        this.fcmToken = storedToken;
      }
    } else {
      this.isSupported = false;
      this.permission = 'unsupported';
    }
  }

  async requestPermission() {
    if (!this.isSupported) {
      return false;
    }

    try {
      // Import and use the Firebase messaging function
      const { requestNotificationPermission } = await import('../firebase/messaging');
      const token = await requestNotificationPermission();
      
      if (token) {
        this.fcmToken = token;
        this.permission = 'granted';
        await AsyncStorage.setItem('fcmToken', token);
        await AsyncStorage.setItem('notificationPermission', 'granted');
        return true;
      } else {
        this.permission = 'denied';
        await AsyncStorage.setItem('notificationPermission', 'denied');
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

    // Check stored permission first
    const storedPermission = await AsyncStorage.getItem('notificationPermission');
    if (storedPermission) {
      this.permission = storedPermission;
      return storedPermission;
    }

    // Check browser permission
    this.permission = Notification.permission;
    return this.permission;
  }

  showNotification(title, body, options = {}) {
    // Try to send via Firebase Cloud Messaging first
    if (this.fcmToken) {
      sendNotification(title, body, options);
      return true;
    }

    // Fallback to browser notifications
    if (!this.isSupported || this.permission !== 'granted') {
      console.log('Notifications not supported or not granted');
      return false;
    }

    try {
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
    } catch (error) {
      console.error('Error showing notification:', error);
      return false;
    }
  }

  showTransactionNotification(type, amount, description) {
    const title = type === 'credit' ? 'Money Added!' : 'Expense Added';
    const body = `${description}: $${amount.toFixed(2)}`;
    const icon = type === 'credit' ? '💰' : '💸';

    // Try to send via Firebase Cloud Messaging first
    if (this.fcmToken) {
      sendNotification(title, body, {
        type: 'transaction',
        amount,
        description,
        transactionType: type,
        icon
      });
      return true;
    }

    // Fallback to browser notifications
    if (!this.isSupported || this.permission !== 'granted') {
      console.log('Transaction notification:', title, body);
      return false;
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${icon}</text></svg>`,
        badge: '1',
        tag: 'smart-wallet-transaction',
        requireInteraction: false,
        silent: false
      });

      // Auto-close after 3 seconds
      setTimeout(() => {
        notification.close();
      }, 3000);

      return true;
    } catch (error) {
      console.error('Error showing transaction notification:', error);
      return false;
    }
  }

  showBudgetAlert(category, spent, budget) {
    const title = 'Budget Alert!';
    const body = `${category}: $${spent.toFixed(2)} of $${budget.toFixed(2)} spent`;
    const percentage = (spent / budget) * 100;

    // Try to send via Firebase Cloud Messaging first
    if (this.fcmToken) {
      sendNotification(title, body, {
        type: 'budget',
        category,
        spent,
        budget,
        percentage
      });
      return true;
    }

    // Fallback to browser notifications
    if (!this.isSupported || this.permission !== 'granted') {
      console.log('Budget alert notification:', title, body);
      return false;
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⚠️</text></svg>',
        badge: '1',
        tag: 'smart-wallet-budget',
        requireInteraction: true,
        silent: false
      });

      return true;
    } catch (error) {
      console.error('Error showing budget notification:', error);
      return false;
    }
  }

  showPaymentSuccess(amount, method) {
    const title = 'Payment Successful!';
    const body = `$${amount.toFixed(2)} added via ${method}`;

    // Try to send via Firebase Cloud Messaging first
    if (this.fcmToken) {
      sendNotification(title, body, {
        type: 'payment',
        amount,
        method
      });
      return true;
    }

    // Fallback to browser notifications
    if (!this.isSupported || this.permission !== 'granted') {
      console.log('Payment notification:', title, body);
      return false;
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">✅</text></svg>',
        badge: '1',
        tag: 'smart-wallet-payment',
        requireInteraction: false,
        silent: false
      });

      // Auto-close after 4 seconds
      setTimeout(() => {
        notification.close();
      }, 4000);

      return true;
    } catch (error) {
      console.error('Error showing payment notification:', error);
      return false;
    }
  }

  async isEnabled() {
    await this.checkPermission();
    return this.isSupported && (this.permission === 'granted' || this.fcmToken);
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
