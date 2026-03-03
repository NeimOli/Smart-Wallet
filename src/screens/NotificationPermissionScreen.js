import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const NotificationPermissionScreen = ({ navigation }) => {
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkPermissionStatus();
  }, []);

  const checkPermissionStatus = async () => {
    try {
      // For web environment
      if (Platform.OS === 'web') {
        if ('Notification' in window) {
          // Check current permission status
          const status = Notification.permission;
          setPermissionStatus(status);
        } else {
          setPermissionStatus('unsupported');
        }
      } else {
        // For native devices, we'll use a simplified check
        // In a real app, you would use expo-notifications here
        setPermissionStatus('undetermined');
      }
    } catch (error) {
      console.error('Error checking notification permission:', error);
      setPermissionStatus('undetermined');
    }
  };

  const requestNotificationPermission = async () => {
    setLoading(true);
    try {
      if (Platform.OS === 'web') {
        // Web notification permission request
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          setPermissionStatus(permission);
          
          if (permission === 'granted') {
            // Mark onboarding as complete
            await AsyncStorage.setItem('hasSeenOnboarding', 'true');
            await AsyncStorage.setItem('notificationPermission', 'granted');
            
            // Show a test notification
            new Notification('Smart Wallet', {
              body: 'Notifications are now enabled! You will receive transaction alerts.',
              icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💰</text></svg>',
              badge: '1',
              tag: 'smart-wallet-test',
              requireInteraction: false
            });
            
            Alert.alert(
              'Notifications Enabled!',
              'You will receive notifications for your transactions and reminders.',
              [
                { text: 'Continue', onPress: () => navigation.navigate('LocationPermission') }
              ]
            );
          } else if (permission === 'denied') {
            Alert.alert(
              'Notifications Disabled',
              'You can enable notifications later in your browser settings for enhanced features.',
              [
                { text: 'Continue Anyway', onPress: () => navigation.navigate('LocationPermission') },
                { text: 'Open Settings', onPress: () => Linking.openURL('chrome://settings/content/notifications') }
              ]
            );
          }
        } else {
          setPermissionStatus('unsupported');
          await AsyncStorage.setItem('hasSeenOnboarding', 'true');
          await AsyncStorage.setItem('notificationPermission', 'unsupported');
          Alert.alert(
            'Notifications Not Supported',
            'Your browser doesn\'t support notifications. You can still use all other features.',
            [
              { text: 'Continue', onPress: () => navigation.navigate('LocationPermission') }
            ]
          );
        }
      } else {
        // For native devices, simulate permission request
        // In a real app, you would use expo-notifications here
        console.log('Requesting notification permission on native device...');
        
        // Simulate permission request
        setTimeout(async () => {
          setPermissionStatus('granted');
          await AsyncStorage.setItem('hasSeenOnboarding', 'true');
          await AsyncStorage.setItem('notificationPermission', 'granted');
          
          Alert.alert(
            'Notifications Enabled!',
            'You will receive notifications for your transactions and reminders.',
            [
              { text: 'Continue', onPress: () => navigation.navigate('LocationPermission') }
            ]
          );
        }, 1000);
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      setPermissionStatus('error');
      Alert.alert(
        'Error',
        'Failed to enable notifications. You can still use all other features.',
        [
          { text: 'Continue', onPress: () => navigation.navigate('LocationPermission') }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const skipPermission = async () => {
    // Mark onboarding as complete even when skipped
    await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    await AsyncStorage.setItem('notificationPermission', 'skipped');
    navigation.navigate('LocationPermission');
  };

  const openDeviceSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else if (Platform.OS === 'android') {
      Linking.openSettings();
    } else {
      Linking.openURL('chrome://settings/content/notifications');
    }
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <View style={styles.container}>
        <View style={styles.content}>
          {/* Icon Section */}
          <View style={styles.iconSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="notifications-outline" size={60} color="#fff" />
            </View>
            <Text style={styles.title}>Enable Notifications</Text>
            <Text style={styles.subtitle}>
              Stay updated with your transactions and expense reminders
            </Text>
          </View>

          {/* Benefits Section */}
          <View style={styles.benefitsSection}>
            <Text style={styles.benefitsTitle}>Why enable notifications?</Text>
            
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Transaction confirmations</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Budget alerts</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Expense reminders</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Payment notifications</Text>
            </View>
          </View>

          {/* Permission Status */}
          {permissionStatus && (
            <View style={styles.statusSection}>
              <Text style={styles.statusText}>
                Current Status: 
                <Text style={[
                  styles.statusValue,
                  permissionStatus === 'granted' ? styles.statusGranted : 
                  permissionStatus === 'denied' ? styles.statusDenied : 
                  permissionStatus === 'unsupported' ? styles.statusUnsupported : 
                  styles.statusUndetermined
                ]}>
                  {' ' + (permissionStatus === 'granted' ? 'Enabled' : 
                        permissionStatus === 'denied' ? 'Disabled' : 
                        permissionStatus === 'unsupported' ? 'Not Supported' : 
                        'Not Set')}
                </Text>
              </Text>
              
              {permissionStatus === 'denied' && (
                <TouchableOpacity style={styles.openSettingsButton} onPress={openDeviceSettings}>
                  <Ionicons name="settings-outline" size={16} color="#fff" />
                  <Text style={styles.openSettingsText}>Open Device Settings</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.buttonSection}>
            <TouchableOpacity 
              style={[styles.enableButton, loading && styles.buttonDisabled]}
              onPress={requestNotificationPermission}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.buttonText}>Requesting...</Text>
              ) : (
                <Text style={styles.buttonText}>
                  {permissionStatus === 'granted' ? 'Notifications Enabled' : 'Enable Notifications'}
                </Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.skipButton} onPress={skipPermission}>
              <Text style={styles.skipButtonText}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        </View>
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
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 80,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  iconSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 24,
  },
  benefitsSection: {
    marginBottom: 40,
  },
  benefitsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  benefitText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginLeft: 12,
  },
  statusSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 40,
  },
  statusText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusValue: {
    fontWeight: '600',
  },
  statusGranted: {
    color: '#4ADE80',
  },
  statusDenied: {
    color: '#FF6B6B',
  },
  statusUndetermined: {
    color: '#FBBF24',
  },
  statusUnsupported: {
    color: '#6B7280',
  },
  openSettingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  openSettingsText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 8,
  },
  buttonSection: {
    gap: 16,
  },
  enableButton: {
    backgroundColor: '#4ADE80',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#6B7280',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  skipButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

export default NotificationPermissionScreen;
