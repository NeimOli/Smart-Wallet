import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const LocationPermissionScreen = ({ navigation }) => {
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkPermissionStatus();
  }, []);

  const checkPermissionStatus = async () => {
    try {
      // For web environment
      if (Platform.OS === 'web') {
        if ('geolocation' in navigator) {
          // Check current permission status
          navigator.permissions.query({ name: 'geolocation' }).then(result => {
            setPermissionStatus(result.state);
          }).catch(() => {
            setPermissionStatus('undetermined');
          });
        } else {
          setPermissionStatus('unsupported');
        }
      } else {
        // For native devices, we'll use a simplified check
        // In a real app, you would use expo-location here
        setPermissionStatus('undetermined');
      }
    } catch (error) {
      console.error('Error checking location permission:', error);
      setPermissionStatus('undetermined');
    }
  };

  const markOnboardingComplete = async () => {
    try {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    } catch (error) {
      console.error('Error marking onboarding complete:', error);
    }
  };

  const requestLocationPermission = async () => {
    setLoading(true);
    try {
      if (Platform.OS === 'web') {
        // Web location permission request
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              console.log('Location access granted:', position);
              setPermissionStatus('granted');
              markOnboardingComplete();
              
              Alert.alert(
                'Location Access Granted!',
                'Smart Wallet can now provide location-based features and nearby payment options.',
                [
                  { text: 'Continue', onPress: () => navigation.replace('Login') }
                ]
              );
            },
            (error) => {
              console.error('Location error:', error);
              if (error.code === 1) { // PERMISSION_DENIED
                setPermissionStatus('denied');
                Alert.alert(
                  'Location Access Denied',
                  'You can enable location access later in your browser settings for enhanced features.',
                  [
                    { text: 'Continue Anyway', onPress: () => navigation.replace('Login') },
                    { text: 'Open Settings', onPress: () => Linking.openURL('chrome://settings/content/location') }
                  ]
                );
              } else {
                setPermissionStatus('denied');
                Alert.alert(
                  'Location Access Failed',
                  'Unable to access location. You can still use all other features.',
                  [
                    { text: 'Continue', onPress: () => navigation.replace('Login') }
                  ]
                );
              }
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0
            }
          );
        } else {
          setPermissionStatus('unsupported');
          await markOnboardingComplete();
          Alert.alert(
            'Location Not Supported',
            'Your browser doesn\'t support location services. You can still use all other features.',
            [
              { text: 'Continue', onPress: () => navigation.replace('Login') }
            ]
          );
        }
      } else {
        // For native devices, simulate permission request
        // In a real app, you would use expo-location here
        console.log('Requesting location permission on native device...');
        
        // Simulate permission request
        setTimeout(() => {
          setPermissionStatus('granted');
          markOnboardingComplete();
          
          Alert.alert(
            'Location Access Granted!',
            'Smart Wallet can now provide location-based features and nearby payment options.',
            [
              { text: 'Continue', onPress: () => navigation.replace('Login') }
            ]
          );
        }, 1000);
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setPermissionStatus('error');
      Alert.alert(
        'Error',
        'Failed to request location permission. You can still use all other features.',
        [
          { text: 'Continue', onPress: () => navigation.replace('Login') }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const skipPermission = async () => {
    // Mark onboarding as complete even when skipped
    await markOnboardingComplete();
    navigation.replace('Login');
  };

  const openDeviceSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else if (Platform.OS === 'android') {
      Linking.openSettings();
    } else {
      Linking.openURL('chrome://settings/content/location');
    }
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Icon Section */}
          <View style={styles.iconSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="location-outline" size={60} color="#fff" />
            </View>
            <Text style={styles.title}>Enable Location Access</Text>
            <Text style={styles.subtitle}>
              Allow Smart Wallet to access your location for enhanced features
            </Text>
          </View>

          {/* Benefits Section */}
          <View style={styles.benefitsSection}>
            <Text style={styles.benefitsTitle}>Location-based Features:</Text>
            
            <View style={styles.benefitItem}>
              <Ionicons name="map-outline" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Find nearby payment methods</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="storefront-outline" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Discover local merchants and offers</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Enhanced security with location verification</Text>
            </View>
            
            <View style={styles.benefitItem}>
              <Ionicons name="analytics-outline" size={20} color="#4ADE80" />
              <Text style={styles.benefitText}>Location-based spending insights</Text>
            </View>
          </View>

          {/* Privacy Note */}
          <View style={styles.privacySection}>
            <View style={styles.privacyItem}>
              <Ionicons name="lock-closed-outline" size={20} color="#FBBF24" />
              <Text style={styles.privacyText}>
                Your location data is encrypted and only used to improve your experience
              </Text>
            </View>
            <View style={styles.privacyItem}>
              <Ionicons name="eye-off-outline" size={20} color="#FBBF24" />
              <Text style={styles.privacyText}>
                You can disable location access at any time in settings
              </Text>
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
              onPress={requestLocationPermission}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.buttonText}>Requesting...</Text>
              ) : (
                <Text style={styles.buttonText}>
                  {permissionStatus === 'granted' ? 'Location Enabled' : 'Enable Location Access'}
                </Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.skipButton} onPress={skipPermission}>
              <Text style={styles.skipButtonText}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 80,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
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
  privacySection: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 40,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  privacyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ADE80',
    marginLeft: 8,
  },
  privacyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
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

export default LocationPermissionScreen;
