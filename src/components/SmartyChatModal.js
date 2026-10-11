import { Ionicons } from '@expo/vector-icons';
import { addDoc, collection } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { db } from '../firebase/config';
import { useTheme } from '../contexts/ThemeContext';
import { askSmartyAI } from '../services/grokChatService';

const { width, height } = Dimensions.get('window');

// Quick prompt suggestions in English
const QUICK_SUGGESTIONS_EN = [
  { id: '1', title: '💰 My Balance', query: 'What is my current balance?' },
  { id: '2', title: '💸 Send Money', query: 'How do I send money in SmartWallet?' },
  { id: '3', title: '📷 Scan QR Code', query: 'How does QR scan and receive work in SmartWallet?' },
  { id: '4', title: '➕ Log an Expense', query: 'How do I add an expense and track categories?' },
  { id: '5', title: '💳 Add Money', query: 'How do I add money to my SmartWallet balance?' },
  { id: '6', title: '📊 Budget & Alerts', query: 'How do I set a monthly budget and get alerts?' },
  { id: '7', title: '🔒 Biometric Login', query: 'How do I enable Fingerprint or Face ID login?' },
  { id: '8', title: '🛡️ Is App Safe?', query: 'Is SmartWallet safe and secure?' },
  { id: '9', title: '⚠️ Failed Payment', query: 'My transaction is pending or failed. What should I do?' },
  { id: '10', title: '🎫 Support Ticket', query: 'I want to talk to human customer care and file a ticket.' }
];

// Quick prompt suggestions in Nepali
const QUICK_SUGGESTIONS_NP = [
  { id: '1', title: '💰 मेरो ब्यालेन्स', query: 'मेरो ब्यालेन्स कति छ?' },
  { id: '2', title: '💸 पैसा पठाउने', query: 'स्मार्टवालेटमा पैसा कसरी पठाउने?' },
  { id: '3', title: '📷 क्युआर स्क्यान', query: 'क्युआर कोड स्क्यान तथा भुक्तानी कसरी गर्ने?' },
  { id: '4', title: '➕ खर्च थप्ने', query: 'दैनिक खर्च कसरी रेकर्ड गर्ने?' },
  { id: '5', title: '💳 पैसा थप्ने', query: 'वालेटमा ब्यालेन्स कसरी थप्ने?' },
  { id: '6', title: '📊 बजेट तथा अलर्ट', query: 'मासिक बजेट कसरी सेट गर्ने?' },
  { id: '7', title: '🔒 बायोमेट्रिक सुरक्षा', query: 'फिंगरप्रिन्ट वा फेस आईडी कसरी अन गर्ने?' },
  { id: '8', title: '🛡️ के एप सुरक्षित छ?', query: 'के स्मार्टवालेट सुरक्षित छ?' },
  { id: '9', title: '⚠️ कारोबार समस्या', query: 'मेरो पेमेन्ट फेल भयो, के गर्ने?' },
  { id: '10', title: '🎫 सहायता टिकट', query: 'मलाई कस्टमर सपोर्टमा टिकट दर्ता गर्नु छ।' }
];

const SmartyChatModal = ({
  visible,
  onClose,
  userProfile,
  balance,
  expenses = [],
  monthlyBudget = 1000,
  biometricType = null,
  biometricEnabled = false,
  selectedLanguage = 'nepali',
  onOpenSendMoney,
  onOpenAddExpense,
  onOpenAddMoney,
  onOpenScanner,
  onOpenReceiveQR,
  onViewAnalytics,
  onViewAllTransactions
}) => {
  const { colors, isDarkMode, isDark = isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentLang, setCurrentLang] = useState(selectedLanguage === 'english' ? 'en' : 'np'); // 'en' or 'np'
  const [showTicketModal, setShowTicketModal] = useState(false);

  // Ticket states
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const flatListRef = useRef(null);

  // Initial welcome message
  useEffect(() => {
    if (visible && messages.length === 0) {
      const name = userProfile?.firstName || 'Friend';
      const isNp = currentLang === 'np' || selectedLanguage === 'nepali';
      setMessages([
        {
          id: 'welcome-1',
          sender: 'assistant',
          text: isNp
            ? `👋 नमस्ते ${name}! म **Smarty**, तपाईंको व्यक्तिगत **SmartWallet** एआई गाइड तथा ग्राहक सहायता सहायक।\n\nमलाई आफ्नो ब्यालेन्स, पैसा पठाउने तरिका, क्युआर भुक्तानी, दैनिक खर्च रेकर्ड वा कुनै पनि कारोबार समस्या सम्बन्धी सोध्न सक्नुहुन्छ।\n\nसुरु गर्न तलका विषयहरू ट्याप गर्नुहोस् वा सन्देश लेख्नुहोस्!`
            : `👋 Hello ${name}! I'm **Smarty**, your personal **SmartWallet** AI Guide & Customer Care Assistant.\n\nAsk me anything about your balance, sending money, scanning QRs, logging expenses, or solving transaction issues.\n\nTap any quick topic below to get started!`,
          action: null,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [visible, userProfile, selectedLanguage]);

  // Scroll to end when messages change
  const scrollToBottom = () => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  // Send a message
  const handleSend = async (textToSend = null) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    // Auto-detect if user is speaking Nepali or requesting Nepali
    const lowerText = text.toLowerCase();
    const isNepali =
      /[\u0900-\u097F]/.test(text) ||
      lowerText.includes('nepali') ||
      lowerText.includes('nepalima') ||
      lowerText.includes('kura garam') ||
      lowerText.includes('kura garna');

    if (isNepali) {
      setCurrentLang('np');
    } else if (lowerText.includes('english') || lowerText.includes('switch to english')) {
      setCurrentLang('en');
    }

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);
    scrollToBottom();

    // Prepare conversation history
    const history = messages.map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text
    }));

    const userContext = {
      userName: userProfile?.firstName || 'User',
      userId: userProfile?.id || userProfile?.userId || '',
      balance: balance !== undefined ? balance : 0,
      phone: userProfile?.phoneNumber || '',
      expenses: expenses || [],
      monthlyBudget: monthlyBudget || 1000,
      biometricType: biometricType || null,
      biometricEnabled: biometricEnabled || false,
      selectedLanguage: currentLang === 'np' ? 'nepali' : 'english'
    };

    try {
      const result = await askSmartyAI(text, history, userContext);

      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: result.reply,
        action: result.action,
        source: result.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      console.error('Smarty error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: "I'm having a brief connection hitch. You can tap any of the quick topics above, or tap below to file a support ticket directly with our team.",
          action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
      scrollToBottom();
    }
  };

  // Handle Action Button click from Chat
  const handleActionPress = (action) => {
    if (!action) return;

    switch (action.type) {
      case 'SEND_MONEY':
        onClose();
        if (onOpenSendMoney) setTimeout(onOpenSendMoney, 300);
        break;
      case 'SCAN_QR':
        onClose();
        if (onOpenScanner) setTimeout(onOpenScanner, 300);
        break;
      case 'RECEIVE_QR':
        onClose();
        if (onOpenReceiveQR) setTimeout(onOpenReceiveQR, 300);
        break;
      case 'ADD_EXPENSE':
        onClose();
        if (onOpenAddExpense) setTimeout(onOpenAddExpense, 300);
        break;
      case 'ADD_MONEY':
        onClose();
        if (onOpenAddMoney) setTimeout(onOpenAddMoney, 300);
        break;
      case 'VIEW_ANALYTICS':
        onClose();
        if (onViewAnalytics) setTimeout(onViewAnalytics, 300);
        break;
      case 'VIEW_TRANSACTIONS':
        onClose();
        if (onViewAllTransactions) setTimeout(onViewAllTransactions, 300);
        break;
      case 'SUBMIT_TICKET':
        setShowTicketModal(true);
        break;
      default:
        console.log('Unknown action:', action);
    }
  };

  // Handle Support Ticket submission to Firestore
  const handleSubmitTicket = async () => {
    if (!ticketSubject.trim() || !ticketDescription.trim()) {
      Alert.alert('Missing Details', 'Please enter both a subject and details for your ticket.');
      return;
    }

    setSubmittingTicket(true);
    try {
      if (db) {
        await addDoc(collection(db, 'support_tickets'), {
          userName: userProfile?.firstName ? `${userProfile.firstName} ${userProfile?.lastName || ''}`.trim() : 'SmartWallet User',
          userEmail: userProfile?.email || 'N/A',
          userPhone: userProfile?.phoneNumber || 'N/A',
          userId: userProfile?.id || userProfile?.userId || 'anonymous',
          subject: ticketSubject.trim(),
          description: ticketDescription.trim(),
          status: 'OPEN',
          priority: 'NORMAL',
          createdAt: new Date().toISOString()
        });
      }

      setShowTicketModal(false);
      setTicketSubject('');
      setTicketDescription('');

      // Add confirmation in chat
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: 'assistant',
          text: `✅ **Support Ticket Created Successfully!**\n\nYour request has been logged with our customer care desk. Our support team will review your case and follow up with you directly.\n\nTicket Reference: **#SW-${Math.floor(100000 + Math.random() * 900000)}**`,
          action: null,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      scrollToBottom();
    } catch (err) {
      console.error('Error submitting support ticket:', err);
      Alert.alert('Error', 'Unable to submit ticket right now. Please try again.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleClearChat = () => {
    Alert.alert(
      'Clear Conversation',
      'Are you sure you want to reset this chat?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            const name = userProfile?.firstName || 'Friend';
            setMessages([
              {
                id: 'welcome-reset',
                sender: 'assistant',
                text: `✨ Chat cleared! Hello again, ${name}. How can Smarty help with your **SmartWallet** today?`,
                action: null,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]);
          }
        }
      ]
    );
  };

  // Helper to format markdown-like bold text: **text**
  const renderFormattedText = (rawText, isAssistant) => {
    if (!rawText) return null;
    const parts = rawText.split(/(\*\*.*?\*\*)/g);

    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <Text
            key={index}
            style={[
              styles.boldText,
              isAssistant ? styles.assistantBoldText : styles.userBoldText
            ]}
          >
            {part.slice(2, -2)}
          </Text>
        );
      }
      return <Text key={index}>{part}</Text>;
    });
  };

  const renderMessageItem = ({ item }) => {
    const isAssistant = item.sender === 'assistant';

    return (
      <View style={[styles.messageRow, isAssistant ? styles.messageRowAssistant : styles.messageRowUser]}>
        {isAssistant && (
          <View style={styles.botAvatar}>
            <Ionicons name="headset" size={15} color="#fff" />
          </View>
        )}

        <View style={[styles.messageBubble, isAssistant ? styles.assistantBubble : styles.userBubble]}>
          <Text style={[styles.messageText, isAssistant ? styles.assistantText : styles.userText]}>
            {renderFormattedText(item.text, isAssistant)}
          </Text>

          {/* Action button if any */}
          {item.action && (
            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.85}
              onPress={() => handleActionPress(item.action)}
            >
              <Text style={styles.actionButtonText}>{item.action.label}</Text>
              <View style={styles.actionButtonIconCircle}>
                <Ionicons name="arrow-forward" size={13} color="#4F46E5" />
              </View>
            </TouchableOpacity>
          )}

          <Text style={[styles.timestampText, isAssistant ? styles.assistantTimestamp : styles.userTimestamp]}>
            {item.timestamp}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 20}
        >
          {/* TOP HEADER */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerAvatarContainer}>
                <View style={styles.headerAvatar}>
                  <Ionicons name="headset" size={22} color="#fff" />
                </View>
                <View style={styles.onlineBadge} />
              </View>
              <View>
                <View style={styles.nameRow}>
                  <Text style={styles.headerTitle}>Smarty</Text>
                  <View style={styles.aiTag}>
                    <Text style={styles.aiTagText}>24/7 Care</Text>
                  </View>
                </View>
                <Text style={styles.headerSubtitle}>SmartWallet Support & Guide</Text>
              </View>
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.langToggleBtn}
                onPress={() => setCurrentLang((prev) => (prev === 'en' ? 'np' : 'en'))}
                activeOpacity={0.8}
              >
                <Text style={styles.langToggleText}>
                  {currentLang === 'np' ? '🇳🇵 NP' : '🇬🇧 EN'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerIconBtn}
                onPress={handleClearChat}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="refresh-outline" size={20} color="#64748B" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerCloseBtn}
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* QUICK PROMPT SUGGESTIONS CAROUSEL */}
          <View style={styles.quickPromptSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickPromptsScroll}
            >
              {(currentLang === 'np' ? QUICK_SUGGESTIONS_NP : QUICK_SUGGESTIONS_EN).map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.quickPromptChip}
                  onPress={() => handleSend(item.query)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>{item.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* MESSAGES LIST */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={scrollToBottom}
            ListHeaderComponent={
              <View style={styles.welcomeBanner}>
                <View style={styles.welcomeIconCircle}>
                  <Ionicons name="shield-checkmark" size={14} color="#10B981" />
                </View>
                <Text style={styles.welcomeBannerText}>
                  {currentLang === 'np'
                    ? 'स्मार्टवालेट ग्राहक सेवा डेस्क • २४/७ सक्रिय'
                    : 'SmartWallet Customer Care Desk • 24/7 Active'}
                </Text>
              </View>
            }
          />

          {/* TYPING INDICATOR */}
          {isTyping && (
            <View style={styles.typingContainer}>
              <View style={styles.botAvatar}>
                <Ionicons name="headset" size={13} color="#fff" />
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color="#667eea" />
                <Text style={styles.typingText}>
                  {currentLang === 'np' ? 'Smarty ले टाइप गर्दैछ...' : 'Smarty is typing...'}
                </Text>
              </View>
            </View>
          )}

          {/* BOTTOM INPUT BAR */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder={currentLang === 'np' ? 'स्मार्टवालेट सम्बन्धी सोध्नुहोस्...' : 'Ask Smarty about SmartWallet...'}
              placeholderTextColor="#A0AABF"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={() => handleSend()}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isTyping) && styles.sendButtonDisabled
              ]}
              disabled={!inputText.trim() || isTyping}
              onPress={() => handleSend()}
            >
              <Ionicons name="send" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>



        {/* SUPPORT TICKET MODAL */}
        <Modal
          visible={showTicketModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowTicketModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.ticketModalCard}>
              <View style={styles.ticketHeader}>
                <View style={styles.ticketHeaderIcon}>
                  <Ionicons name="receipt" size={22} color="#EF4444" />
                </View>
                <Text style={styles.ticketTitle}>Raise Support Ticket</Text>
                <TouchableOpacity onPress={() => setShowTicketModal(false)}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              <Text style={styles.ticketDesc}>
                Need human assistance? Submit a ticket and our customer support team will follow up directly on your account.
              </Text>

              <Text style={styles.ticketFieldLabel}>Subject / Issue Category</Text>
              <TextInput
                style={styles.ticketInput}
                placeholder="e.g., Transaction failed, Money not credited"
                placeholderTextColor="#94A3B8"
                value={ticketSubject}
                onChangeText={setTicketSubject}
              />

              <Text style={styles.ticketFieldLabel}>Details / Message</Text>
              <TextInput
                style={[styles.ticketInput, styles.ticketTextArea]}
                placeholder="Describe your issue with transaction IDs, phone numbers, or amounts..."
                placeholderTextColor="#94A3B8"
                value={ticketDescription}
                onChangeText={setTicketDescription}
                multiline
                numberOfLines={4}
              />

              <View style={styles.ticketModalActions}>
                <TouchableOpacity
                  style={styles.ticketCancelBtn}
                  onPress={() => setShowTicketModal(false)}
                >
                  <Text style={styles.ticketCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.ticketSubmitBtn}
                  onPress={handleSubmitTicket}
                  disabled={submittingTicket}
                >
                  {submittingTicket ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.ticketSubmitText}>Submit Ticket</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const getStyles = (colors, isDark) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerAvatarContainer: {
    position: 'relative',
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  onlineBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  aiTag: {
    backgroundColor: isDark ? '#3730A3' : '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  aiTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4F46E5',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langToggleBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: isDark ? '#312E81' : '#EEF2FF',
    borderWidth: 1,
    borderColor: isDark ? '#4338CA' : '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
    letterSpacing: 0.2,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 2,
  },
  quickPromptSection: {
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  quickPromptsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickPromptChip: {
    backgroundColor: colors.card,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  quickPromptText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? '#064E3B' : '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 6,
  },
  welcomeIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: isDark ? '#064E3B' : '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeBannerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#15803D',
    letterSpacing: -0.1,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  messageRowAssistant: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
  },
  messageRowUser: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
    maxWidth: '82%',
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  assistantBubble: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userBubble: {
    backgroundColor: '#4F46E5',
    borderTopRightRadius: 4,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.1,
  },
  assistantText: {
    color: colors.text,
    fontWeight: '400',
  },
  userText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  boldText: {
    fontWeight: '700',
  },
  assistantBoldText: {
    color: colors.text,
    fontWeight: '800',
  },
  userBoldText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  timestampText: {
    fontSize: 10.5,
    marginTop: 6,
    alignSelf: 'flex-end',
    fontWeight: '500',
  },
  assistantTimestamp: {
    color: '#94A3B8',
  },
  userTimestamp: {
    color: '#E0E7FF',
  },
  actionButton: {
    marginTop: 12,
    backgroundColor: '#4338CA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
  },
  actionButtonIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  typingText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 5,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    fontWeight: '500',
    color: colors.text,
    maxHeight: 110,
    minHeight: 46,
    lineHeight: 21,
    letterSpacing: 0.1,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-end',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  sendButtonDisabled: {
    backgroundColor: '#CBD5E1',
    shadowOpacity: 0,
    elevation: 0,
  },

  // MODAL OVERLAYS
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  ticketModalCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 10,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ticketHeaderIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticketTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
    marginLeft: 10,
    letterSpacing: -0.2,
  },
  ticketDesc: {
    fontSize: 13.5,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: 8,
  },
  ticketFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
    marginTop: 10,
  },
  ticketInput: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: colors.text,
  },
  ticketTextArea: {
    height: 95,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  ticketModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 6,
  },
  ticketCancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  ticketCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  ticketSubmitBtn: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  ticketSubmitText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default SmartyChatModal;
