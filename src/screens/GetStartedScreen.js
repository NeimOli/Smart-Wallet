import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';

const GetStartedScreen = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 380;
  const isMediumScreen = width >= 380 && width < 768;
  const isLargeScreen = width >= 768;

  // Dynamic sizing based on screen size
  const getLogoSize = () => {
    if (isSmallScreen) return 60;
    if (isMediumScreen) return 80;
    return 100;
  };

  const getLogoContainerSize = () => {
    if (isSmallScreen) return 90;
    if (isMediumScreen) return 120;
    return 160;
  };

  const getTitleSize = () => {
    if (isSmallScreen) return 24;
    if (isMediumScreen) return 32;
    return 40;
  };

  const getSubtitleSize = () => {
    if (isSmallScreen) return 12;
    if (isMediumScreen) return 16;
    return 18;
  };

  const getButtonHeight = () => {
    if (isSmallScreen) return 48;
    if (isMediumScreen) return 56;
    return 64;
  };

  const getButtonPadding = () => {
    if (isSmallScreen) return { paddingHorizontal: 24, paddingVertical: 12 };
    if (isMediumScreen) return { paddingHorizontal: 32, paddingVertical: 14 };
    return { paddingHorizontal: 40, paddingVertical: 16 };
  };

  const getFeatureItemPadding = () => {
    if (isSmallScreen) return 12;
    if (isMediumScreen) return 16;
    return 20;
  };

  const getFeatureIconSize = () => {
    if (isSmallScreen) return 20;
    if (isMediumScreen) return 24;
    return 28;
  };

  const getFeatureTitleSize = () => {
    if (isSmallScreen) return 14;
    if (isMediumScreen) return 16;
    return 18;
  };

  const getFeatureDescSize = () => {
    if (isSmallScreen) return 11;
    if (isMediumScreen) return 13;
    return 14;
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
      <ScrollView 
        style={styles.container} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contentContainer, { minHeight: height }]}
      >
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <View style={[styles.logoContainer, { width: getLogoContainerSize(), height: getLogoContainerSize() }]}>
            <Ionicons name="wallet-outline" size={getLogoSize()} color="#fff" />
          </View>
          <Text style={[styles.appName, { fontSize: getTitleSize() }]}>Smart Wallet</Text>
          <Text style={[styles.tagline, { fontSize: getSubtitleSize() }]}>Manage your finances smartly</Text>
        </View>

        {/* Features Section */}
        <View style={styles.featuresSection}>
          <Text style={[styles.featuresTitle, { fontSize: getTitleSize() * 0.6 }]}>Why Choose Smart Wallet?</Text>
          
          <View style={[styles.featureItem, { paddingVertical: getFeatureItemPadding() }]}>
            <View style={styles.featureIcon}>
              <Ionicons name="shield-checkmark-outline" size={getFeatureIconSize()} color="#4ADE80" />
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { fontSize: getFeatureTitleSize() }]}>Secure & Private</Text>
              <Text style={[styles.featureDescription, { fontSize: getFeatureDescSize() }]}>Your financial data is encrypted and protected</Text>
            </View>
          </View>

          <View style={[styles.featureItem, { paddingVertical: getFeatureItemPadding() }]}>
            <View style={styles.featureIcon}>
              <Ionicons name="analytics-outline" size={getFeatureIconSize()} color="#4ADE80" />
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { fontSize: getFeatureTitleSize() }]}>Smart Analytics</Text>
              <Text style={[styles.featureDescription, { fontSize: getFeatureDescSize() }]}>Track expenses with beautiful charts and insights</Text>
            </View>
          </View>

          <View style={[styles.featureItem, { paddingVertical: getFeatureItemPadding() }]}>
            <View style={styles.featureIcon}>
              <Ionicons name="flash-outline" size={getFeatureIconSize()} color="#4ADE80" />
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { fontSize: getFeatureTitleSize() }]}>Lightning Fast</Text>
              <Text style={[styles.featureDescription, { fontSize: getFeatureDescSize() }]}>Quick and easy expense tracking on the go</Text>
            </View>
          </View>

          <View style={[styles.featureItem, { paddingVertical: getFeatureItemPadding() }]}>
            <View style={styles.featureIcon}>
              <Ionicons name="sync-outline" size={getFeatureIconSize()} color="#4ADE80" />
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { fontSize: getFeatureTitleSize() }]}>Real-time Sync</Text>
              <Text style={[styles.featureDescription, { fontSize: getFeatureDescSize() }]}>Access your data anywhere, anytime</Text>
            </View>
          </View>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaSection}>
          <TouchableOpacity 
            style={[styles.getStartedButton, { height: getButtonHeight(), ...getButtonPadding() }]}
            onPress={() => navigation.navigate('NotificationPermission')}
          >
            <Text style={[styles.getStartedText, { fontSize: getSubtitleSize() }]}>Get Started</Text>
            <Ionicons name="arrow-forward" size={getSubtitleSize()} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity onPress={() => navigation.navigate('NotificationPermission')}>
            <Text style={[styles.skipText, { fontSize: getSubtitleSize() * 0.875 }]}>Already have an account? Sign In</Text>
          </TouchableOpacity>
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
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  logoSection: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  appName: {
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  featuresSection: {
    marginBottom: 40,
  },
  featuresTitle: {
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 30,
    textAlign: 'center',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  featureIcon: {
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  featureDescription: {
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 18,
  },
  ctaSection: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  getStartedButton: {
    backgroundColor: '#4ADE80',
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  getStartedText: {
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 10,
  },
  skipText: {
    color: 'rgba(255, 255, 255, 0.7)',
    textDecorationLine: 'underline',
  },
});

export default GetStartedScreen;
