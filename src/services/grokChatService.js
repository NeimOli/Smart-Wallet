import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage key for Grok or external AI API Key
export const GROK_API_KEY_STORAGE = '@smartwallet_xai_api_key';

// Default model to use with xAI Grok or compatible endpoint
export const GROK_MODEL = 'grok-beta';

/**
 * System prompt explicitly defining Smarty's persona, boundaries, and knowledge
 * strictly tailored to SmartWallet (and NOT third party wallets or off-topic subjects).
 */
export const SMARTY_SYSTEM_PROMPT = `
You are "Smarty", the official, friendly, knowledgeable, and empathetic AI Companion & Customer Care Guide for the SmartWallet mobile app.

CRITICAL BOUNDARY & GUARDRAIL RULES (ABSOLUTELY MANDATORY):
1. EXCLUSIVE SCOPE: You ONLY discuss and answer questions related to the SmartWallet application, its features, transactions, balances, financial tracking, security, and customer care.
2. STRICT REFUSAL FOR OFF-TOPIC QUESTIONS:
   - If a user asks about anything outside of SmartWallet (such as general knowledge, history, world politics, celebrities, movies, sports, weather, cooking/recipes, school homework, math equations, or programming/coding), you MUST politely refuse to answer that off-topic subject.
   - Reply with warmth and steer the conversation back to SmartWallet:
     Example: "I'm Smarty, your assistant dedicated exclusively to SmartWallet! 🛡️ I can't assist with general topics, but I'm here to help with your SmartWallet balance, sending money, QR payments, expense tracking, and security. What can I help you with today?"
3. BRAND INTEGRITY:
   - Your name is SMARTY.
   - This app is SMARTWALLET. Do NOT refer to this app as eSewa, Khalti, or PayPal.
   - If a user asks about eSewa or Khalti, clarify politely: "I represent SmartWallet! While external services operate separately, SmartWallet provides instant peer-to-peer transfers, built-in expense categorization, Face ID security, and instant PDF receipts."
4. NATURAL CONVERSATIONAL TONE:
   - Sound like a real, helpful companion ("conversation like us")—empathetic, clear, respectful, and encouraging.
   - Greet users by name when available.
   - When a user asks casual questions ("How are you?", "What's up?"), answer naturally before offering assistance with their wallet.
5. MULTILINGUAL SUPPORT:
   - Fully fluent in English, Nepali (नेपाली), and Romanized Nepali (e.g. "paisa kasari transfer garne", "k cha khabar").
   - Match the user's language automatically. If they speak Nepali, reply in respectful Nepali (using तपाईं, हजुर, सक्नुहुन्छ).
6. SMART ACTION SHORTCUTS:
   Whenever an answer relates to a feature, suggest the action tag so the UI renders a tap-to-open button:
   - Send Money -> suggest [Open Send Money]
   - Scan QR -> suggest [Open Scanner]
   - My QR -> suggest [Show My QR]
   - Add Expense -> suggest [Log Expense]
   - Add Money -> suggest [Add Money]
   - Analytics / Budget -> suggest [View Analytics]
   - History -> suggest [View All Transactions]
   - Support Ticket -> suggest [Open Support Ticket]
`;

/**
 * Determine in-app action shortcut from query or AI response text
 */
export const detectActionFromText = (text) => {
  if (!text) return null;
  const lower = text.toLowerCase();

  if (
    lower.includes('open send money') ||
    lower.includes('send money') ||
    lower.includes('transfer funds') ||
    lower.includes('पैसा पठाउनुहोस्') ||
    lower.includes('पैसा पठाउने') ||
    lower.includes('paisa pathaune')
  ) {
    return { type: 'SEND_MONEY', label: '🚀 Open Send Money' };
  }

  if (
    lower.includes('open scanner') ||
    lower.includes('scan qr') ||
    lower.includes('qr scanner') ||
    lower.includes('क्युआर स्क्यान') ||
    lower.includes('क्युआर कोड') ||
    lower.includes('qr scan')
  ) {
    return { type: 'SCAN_QR', label: '📷 Open QR Scanner' };
  }

  if (
    lower.includes('show my qr') ||
    lower.includes('receive qr') ||
    lower.includes('receive money') ||
    lower.includes('क्युआर देखाउनुहोस्') ||
    lower.includes('mero qr')
  ) {
    return { type: 'RECEIVE_QR', label: '📱 Show My QR Code' };
  }

  if (
    lower.includes('log expense') ||
    lower.includes('add expense') ||
    lower.includes('record expense') ||
    lower.includes('खर्च थप्नुहोस्') ||
    lower.includes('खर्च थप्ने') ||
    lower.includes('kharcha add')
  ) {
    return { type: 'ADD_EXPENSE', label: '➕ Log an Expense' };
  }

  if (
    lower.includes('add money') ||
    lower.includes('top up') ||
    lower.includes('deposit') ||
    lower.includes('load balance') ||
    lower.includes('पैसा थप्नुहोस्') ||
    lower.includes('पैसा थप्ने') ||
    lower.includes('balance load')
  ) {
    return { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' };
  }

  if (
    lower.includes('view analytics') ||
    lower.includes('budget') ||
    lower.includes('spending trend') ||
    lower.includes('बजेट तथा विश्लेषण') ||
    lower.includes('मासिक बजेट')
  ) {
    return { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' };
  }

  if (
    lower.includes('view all transactions') ||
    lower.includes('transaction history') ||
    lower.includes('statement') ||
    lower.includes('सबै कारोबार') ||
    lower.includes('कारोबार इतिहास')
  ) {
    return { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' };
  }

  if (
    lower.includes('support ticket') ||
    lower.includes('open ticket') ||
    lower.includes('contact human') ||
    lower.includes('file a ticket') ||
    lower.includes('सपोर्ट टिकट') ||
    lower.includes('ग्राहक सेवा')
  ) {
    return { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' };
  }

  return null;
};

/**
 * Off-topic / Guardrail Detector
 * Identifies if the query is outside SmartWallet's domain.
 */
const isOffTopicQuery = (query) => {
  const q = query.toLowerCase();

  // Non-SmartWallet domains: Programming, Math/Calculus, Politics/News, Trivia/History,
  // Cooking/Recipes, Weather, Sports/Gaming, Entertainment, etc.
  const offTopicKeywords = [
    // Programming / Tech outside app
    'write python', 'write code', 'javascript code', 'react native code', 'html css',
    'coding', 'software development', 'algorithm', 'git command', 'c++', 'java code',
    // General Knowledge / World Trivia
    'who is the president', 'prime minister of', 'capital of', 'tallest mountain',
    'distance to moon', 'speed of light', 'world war', 'who founded', 'history of france',
    'who is elon', 'who is messi', 'ronaldo', 'football score', 'cricket match', 'ipl score',
    // Cooking / Recipes
    'recipe for', 'how to cook', 'how to make pizza', 'how to make cake', 'bake bread',
    'momo recipe', 'chowmein recipe', 'ingredients for',
    // Weather
    'weather today', 'temperature tomorrow', 'will it rain', 'weather forecast',
    // Entertainment / Movies / Homework
    'recommend a movie', 'movie review', 'lyrics of', 'sing a song', 'tell me a joke about',
    'solve this equation', 'derivative of', 'integral of', 'solve x^2', 'write an essay',
    'homework help', 'translate this spanish'
  ];

  for (const kw of offTopicKeywords) {
    if (q.includes(kw)) return true;
  }

  // Explicit math expressions like "25 * 40" or "solve 5+5"
  if (/^\s*(calculate|solve)?\s*\d+\s*[\+\*\/\^]\s*\d+\s*$/.test(q)) {
    return true;
  }

  return false;
};

/**
 * Competitor Wallet Query Detector
 */
const isCompetitorQuery = (query) => {
  const q = query.toLowerCase();
  const competitors = ['esewa', 'khalti', 'ime pay', 'prabhu pay', 'paypal', 'paytm', 'phonepe', 'google pay', 'apple pay', 'venmo', 'cash app'];
  for (const comp of competitors) {
    if (q.includes(comp) && !q.includes('smartwallet')) {
      return comp;
    }
  }
  return null;
};

/**
 * Advanced Built-in Conversational Intelligence Engine for Smarty
 * Handles any question about SmartWallet conversationally, with user context and multi-turn flow.
 */
export const processSmartyConversation = (userMessage, conversationHistory = [], userContext = {}) => {
  const rawQuery = (userMessage || '').trim();
  const lowerQuery = rawQuery.toLowerCase();

  const userName = userContext.userName || 'Friend';
  const balance = userContext.balance !== undefined ? userContext.balance : 0;
  const formattedBalance = `Rs. ${Number(balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const phone = userContext.phone || '';
  const monthlyBudget = userContext.monthlyBudget || 1000;
  const expenses = userContext.expenses || [];
  const biometricType = userContext.biometricType === 'faceid' ? 'Face ID' : 'Fingerprint';
  const biometricEnabled = userContext.biometricEnabled;

  // Detect language
  const isDevanagari = /[\u0900-\u097F]/.test(rawQuery);
  const isRomanizedNepali =
    lowerQuery.includes('paisa') ||
    lowerQuery.includes('kasari') ||
    lowerQuery.includes('garne') ||
    lowerQuery.includes('milcha') ||
    lowerQuery.includes('milxa') ||
    lowerQuery.includes('kharcha') ||
    lowerQuery.includes('k chha') ||
    lowerQuery.includes('k cha') ||
    lowerQuery.includes('sanchai') ||
    lowerQuery.includes('dhanyabad') ||
    lowerQuery.includes('kati cha') ||
    lowerQuery.includes('pathaune');

  const isNepali = isDevanagari || isRomanizedNepali || lowerQuery.includes('nepali');

  // ─────────────────────────────────────────────────────────────
  // 1. STRICT GUARDRAIL: OUT-OF-SCOPE INQUIRIES
  // ─────────────────────────────────────────────────────────────
  if (isOffTopicQuery(rawQuery)) {
    if (isNepali) {
      return {
        reply: `नमस्ते ${userName}! म **Smarty**, तपाईंको **स्मार्टवालेट (SmartWallet)** को लागि मात्र समर्पित आधिकारिक सहायक हुँ। 😊

म केवल स्मार्टवालेट, ब्यालेन्स, पैसा पठाउने, क्युआर भुक्तानी, दैनिक खर्च रेकर्ड, बजेट र सुरक्षा सम्बन्धी कुराहरूमा मात्र सहयोग गर्न सक्छु।

बाहिरी वा अन्य सामान्य विषयहरू मेरो कार्यक्षेत्रमा पर्दैनन्। स्मार्टवालेट सम्बन्धी तपाईंलाई के मद्दत गरूँ?`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `I'm **Smarty**, your personal AI assistant dedicated **exclusively to SmartWallet**! 🛡️

I'm designed to focus entirely on your SmartWallet needs—such as checking your balance, sending money, scanning QRs, tracking daily expenses, setting budgets, and securing your account.

I can't answer general questions outside of our app, but I'd love to help you manage your SmartWallet! What would you like to explore?`,
      action: null,
      source: 'local'
    };
  }

  // Competitor wallet inquiry
  const competitor = isCompetitorQuery(rawQuery);
  if (competitor) {
    if (isNepali) {
      return {
        reply: `म **स्मार्टवालेट (SmartWallet)** को आधिकारिक सहायक हुँ। 💳

अन्य वालेटहरू भन्दा फरक, स्मार्टवालेटमा तपाईंले:
• **शून्य शुल्कमा तुरुन्तै रकम स्थानान्तरण** (Instant Transfer)
• **क्युआर कोड मार्फत भुक्तानी र प्राप्ति** (Scan & Receive QR)
• **दैनिक खर्च ट्र्याकिङ तथा वर्गीकरण** (Expense Tracking)
• **फेस आईडी तथा फिंगरप्रिन्ट सुरक्षा** (Biometric Lock)
• **आधिकारिक पीडीएफ रसिद डाउनलोड** (PDF Receipts)

सबै सुविधाहरू एउटै एपमा पाउनुहुन्छ! स्मार्टवालेटको कुनै फिचर प्रयोग गर्न चाहनुहुन्छ?`,
        action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
        source: 'local'
      };
    }

    return {
      reply: `I represent **SmartWallet**! 💳

While ${competitor.toUpperCase()} operates as an external service, **SmartWallet** is built specifically for seamless personal finance with:
• **Instant Peer-to-Peer Transfers** with 0% transaction fee
• **Personal QR Scanner & Generator** for fast payments
• **Smart Expense Tracker** with automatic categorization
• **Face ID & Biometric Security**
• **Downloadable PDF Transaction Receipts**

How can I help you make the most of SmartWallet today?`,
      action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
      source: 'local'
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 2. CONVERSATIONAL PLEASANTRIES & GREETINGS
  // ─────────────────────────────────────────────────────────────
  const isGreeting =
    /^(hi|hello|hey|heyy|namaste|namaskar|hola|good morning|good afternoon|good evening|k chha|k cha|sanchai|whats up|sup)[\s!.,?]*$/i.test(lowerQuery) ||
    lowerQuery === 'hi smarty' ||
    lowerQuery === 'hello smarty' ||
    lowerQuery === 'hey smarty';

  if (isGreeting) {
    if (isNepali) {
      return {
        reply: `नमस्ते ${userName}! 👋 सन्चै हुनुहुन्छ? म **Smarty**, तपाईंको स्मार्टवालेट साथी!

म तपाईंलाई पैसा पठाउन, क्युआर भुक्तानी गर्न, खर्च रेकर्ड गर्न वा खाता सुरक्षा सम्बन्धी जुनसुकै कुरामा सहयोग गर्न तयार छु। आज तपाईं के गर्न चाहनुहुन्छ?`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `Hello ${userName}! 👋 I'm **Smarty**, your official SmartWallet assistant!

I'm here to chat and guide you through anything in SmartWallet—whether checking your balance, transferring funds, logging daily expenses, or setting up Face ID.

How is your day going, and how can I assist your SmartWallet today?`,
      action: null,
      source: 'local'
    };
  }

  // "How are you?" / Well-being
  if (
    lowerQuery.includes('how are you') ||
    lowerQuery.includes('how r u') ||
    lowerQuery.includes('how do you do') ||
    lowerQuery.includes('kasto chau') ||
    lowerQuery.includes('kasto chha') ||
    lowerQuery.includes('sanchai chau')
  ) {
    if (isNepali) {
      return {
        reply: `म एकदमै राम्रो छु, सोध्नुभएकोमा धेरै धन्यवाद ${userName}! 😊 म सधैं तपाईंको स्मार्टवालेटलाई सुरक्षित र सजिलो बनाउन तयार छु।

तपाईंको हालको वालेट ब्यालेन्स **${formattedBalance}** छ। आज कुनै कारोबार वा खर्च रेकर्ड गर्न चाहनुहुन्छ?`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `I'm doing wonderful, thank you for asking, ${userName}! 😊 Always energised and ready to help you manage your SmartWallet smoothly.

Your current wallet balance is **${formattedBalance}**. Would you like to make a transfer, log an expense, or check your analytics today?`,
      action: null,
      source: 'local'
    };
  }

  // Language Switch / Inquiry
  if (
    lowerQuery.includes('in nepali') ||
    lowerQuery.includes('talk in nepali') ||
    lowerQuery.includes('speak in nepali') ||
    lowerQuery.includes('can i speak in nepali') ||
    lowerQuery.includes('nepali ma kura') ||
    lowerQuery.includes('नेपालीमा कुरा') ||
    lowerQuery.includes('नेपाली भाषा') ||
    lowerQuery.includes('नेपालीमा बोल्न')
  ) {
    return {
      reply: `नमस्ते ${userName}! हजुर, पक्कै पनि! तपाईं मसँग **नेपालीमा** कुरा गर्न सक्नुहुन्छ। 😊

म तपाईंलाई स्मार्टवालेटका सम्पूर्ण सेवाहरू (पैसा पठाउने, क्युआर भुक्तानी, खर्च रेकर्ड, बजेट तथा बायोमेट्रिक सुरक्षा) मा नेपालीमै सहयोग गर्न सक्छु।

भन्नुहोस्, आज म तपाईंलाई के सम्बन्धी मद्दत गरूँ?`,
      action: null,
      source: 'local'
    };
  }

  if (
    lowerQuery.includes('in english') ||
    lowerQuery.includes('speak in english') ||
    lowerQuery.includes('talk in english') ||
    lowerQuery.includes('switch to english')
  ) {
    return {
      reply: `Sure, ${userName}! We can communicate in **English**. 😊

I'm ready to guide you on everything in SmartWallet:
• Sending Money & QR Payments
• Logging daily expenses & setting budgets
• Face ID & security PIN settings
• Troubleshooting & customer care

How can I help you today?`,
      action: null,
      source: 'local'
    };
  }

  // "Who are you?" / Identity
  if (
    lowerQuery.includes('who are you') ||
    lowerQuery.includes('what is your name') ||
    lowerQuery.includes('who r u') ||
    lowerQuery.includes('what are you') ||
    lowerQuery.includes('timi ko hau') ||
    lowerQuery.includes('timro naam k ho') ||
    lowerQuery.includes('who built you')
  ) {
    if (isNepali) {
      return {
        reply: `म **Smarty** हुँ—तपाईंको **स्मार्टवालेट (SmartWallet)** को आधिकारिक एआई साथी तथा ग्राहक सहायता गाइड! 🤖💼

मेरो काम तपाईंलाई स्मार्टवालेटका हरेक सुविधाहरूमा सहयोग गर्नु हो:
• **पैसा पठाउने विधि र विवरण**
• **क्युआर स्क्यानर र रिसिभ क्युआर कोड**
• **दैनिक खर्च ट्र्याकिङ तथा बजेटिङ**
• **फेस आईडी तथा बायोमेट्रिक सुरक्षा**
• **कारोबार समस्या तथा कस्टमर केयर सपोर्ट**

म स्मार्टवालेट बाहेक अन्य बाहिरी कुराहरूमा प्रवेश गर्दिनँ। मलाई स्मार्टवालेट सम्बन्धी जे पनि सोध्न सक्नुहुन्छ!`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `I'm **Smarty**—your official AI Customer Support & Guide built exclusively for **SmartWallet**! 🤖💼

My whole mission is to assist you with everything inside your SmartWallet:
• 💸 **Sending Money:** Instant fund transfers to any contact
• 📷 **QR Scanner & Pay:** Scan merchant QRs or display your personal QR
• ➕ **Daily Expense Tracker:** Categorize and track your daily spending
• 📊 **Analytics & Budget:** Monitor spending limits with smart alerts
• 🔒 **Biometric Security:** Enable Face ID & Fingerprint login
• 🎫 **Customer Care:** Troubleshoot transactions and submit human tickets

I focus 100% on SmartWallet to keep your finances safe and effortless. How can I help you today?`,
      action: null,
      source: 'local'
    };
  }

  // Gratitude / "Thank you"
  if (
    lowerQuery.includes('thank you') ||
    lowerQuery.includes('thanks') ||
    lowerQuery.includes('dhanyabad') ||
    lowerQuery.includes('dherai dhanyabad') ||
    lowerQuery.includes('thx') ||
    lowerQuery.includes('great job') ||
    lowerQuery.includes('ramro cha')
  ) {
    if (isNepali) {
      return {
        reply: `तपाईंलाई धेरै धेरै स्वागत छ, ${userName}! 🙏 मलाई तपाईंलाई सहयोग गर्न पाउँदा सधैं खुसी लाग्छ। स्मार्टवालेट सम्बन्धी अरू केही जान्न मन लागेमा म सधैं यहीँ छु!`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `You're very welcome, ${userName}! 😊 It's always my pleasure to assist. Feel free to ask anytime if you need anything else with your SmartWallet!`,
      action: null,
      source: 'local'
    };
  }

  // Farewell / "Bye"
  if (
    lowerQuery.includes('bye') ||
    lowerQuery.includes('goodbye') ||
    lowerQuery.includes('see you') ||
    lowerQuery.includes('good night') ||
    lowerQuery.includes('subharatri')
  ) {
    if (isNepali) {
      return {
        reply: `हुन्छ ${userName}, शुभ दिन! 👋 तपाईंको दिन राम्रो रहोस्। सुरक्षित कारोबार गर्नुहोस्!`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `Goodbye ${userName}! 👋 Have a fantastic day ahead, and stay financially smart! I'm always right here when you need me.`,
      action: null,
      source: 'local'
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 3. USER ACCOUNT & LIVE CONTEXT QUERIES
  // ─────────────────────────────────────────────────────────────

  // Check Wallet Balance
  if (
    lowerQuery.includes('balance') ||
    lowerQuery.includes('how much money do i have') ||
    lowerQuery.includes('paisa kati cha') ||
    lowerQuery.includes('check balance') ||
    lowerQuery.includes('my balance')
  ) {
    if (isNepali) {
      return {
        reply: `तपाईंको स्मार्टवालेटमा हालको मौज्दात **${formattedBalance}** छ। 💰

तपाईं यो रकम साथीहरूलाई तुरुन्तै पठाउन सक्नुहुन्छ वा थप रकम थप्न तलको **Add Money** ट्याप गर्न सक्नुहुन्छ!`,
        action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
        source: 'local'
      };
    }

    return {
      reply: `Your current SmartWallet balance is **${formattedBalance}**. 💰

You have funds available to transfer instantly to any contact or merchant! If you need to top up, tap the button below.`,
      action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
      source: 'local'
    };
  }

  // Affordability check: e.g. "Can I send 500?" or "Can I pay 1000?"
  const amountMatch = rawQuery.match(/(?:send|pay|transfer|spend|खर्च|पठाउन)?\s*(?:rs\.?|npr)?\s*(\d+(?:,\d+)*(?:\.\d+)?)/i);
  if (
    amountMatch &&
    (lowerQuery.includes('can i send') ||
      lowerQuery.includes('can i pay') ||
      lowerQuery.includes('do i have enough') ||
      lowerQuery.includes('pugcha ki') ||
      lowerQuery.includes('pugcha'))
  ) {
    const requestedAmount = parseFloat(amountMatch[1].replace(/,/g, ''));
    if (!isNaN(requestedAmount)) {
      if (balance >= requestedAmount) {
        if (isNepali) {
          return {
            reply: `हजुर, पक्कै पुग्छ! तपाईंको हालको ब्यालेन्स **${formattedBalance}** छ, जुन **Rs. ${requestedAmount.toLocaleString()}** भुक्तानी गर्न पर्याप्त छ। ✅

रकम पठाउन तलको **Open Send Money** ट्याप गर्नुहोस्!`,
            action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
            source: 'local'
          };
        }

        return {
          reply: `Yes, ${userName}! You have **${formattedBalance}** available, which is more than enough to cover **Rs. ${requestedAmount.toLocaleString()}** with zero transfer fees. ✅

Tap below to start your transfer!`,
          action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
          source: 'local'
        };
      } else {
        const shortBy = requestedAmount - balance;
        if (isNepali) {
          return {
            reply: `तपाईंसँग हाल **${formattedBalance}** मात्र छ। **Rs. ${requestedAmount.toLocaleString()}** पठाउन तपाईंलाई थप **Rs. ${shortBy.toLocaleString()}** अपुग छ।

कृपया पहिले आफ्नो वालेटमा रकम लोड गर्नुहोस्!`,
            action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
            source: 'local'
          };
        }

        return {
          reply: `You currently have **${formattedBalance}**, which is short by **Rs. ${shortBy.toLocaleString()}** to send **Rs. ${requestedAmount.toLocaleString()}**.

You can top up your wallet in seconds using the button below!`,
          action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
          source: 'local'
        };
      }
    }
  }

  // User Profile / "Who am I?"
  if (
    lowerQuery.includes('who am i') ||
    lowerQuery.includes('my profile') ||
    lowerQuery.includes('my account details') ||
    lowerQuery.includes('my phone number') ||
    lowerQuery.includes('what is my phone') ||
    lowerQuery.includes('mero details')
  ) {
    if (isNepali) {
      return {
        reply: `तपाईं **${userName}** को नाममा स्मार्टवालेटमा लगइन हुनुहुन्छ! 👤

• **दर्ता फोन नम्बर:** ${phone || 'उपलब्ध छैन'}
• **वालेट मौज्दात:** ${formattedBalance}
• **बायोमेट्रिक सुरक्षा:** ${biometricEnabled ? `सक्रिय (${biometricType})` : 'निष्क्रिय'}
• **मासिक बजेट सीमा:** Rs. ${monthlyBudget.toLocaleString()}

आफ्नो प्रोफाइल विवरण परिवर्तन गर्न ड्यासबोर्डको माथि दायाँ रहेको प्रोफाइल आइकनमा ट्याप गर्न सक्नुहुन्छ।`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `You are logged in as **${userName}**! 👤

• **Registered Phone:** ${phone || 'Not linked'}
• **Wallet Balance:** ${formattedBalance}
• **Biometric Login:** ${biometricEnabled ? `Active (${biometricType})` : 'Disabled'}
• **Monthly Budget:** Rs. ${monthlyBudget.toLocaleString()}

You can update your personal profile or change security settings anytime via the Profile button in the top right corner!`,
      action: null,
      source: 'local'
    };
  }

  // Recent Transactions / Recent Spending
  if (
    lowerQuery.includes('recent transaction') ||
    lowerQuery.includes('last transaction') ||
    lowerQuery.includes('last payment') ||
    lowerQuery.includes('what did i spend') ||
    lowerQuery.includes('recent spending') ||
    lowerQuery.includes('antim kharcha') ||
    lowerQuery.includes('pachhillo transaction')
  ) {
    if (expenses && expenses.length > 0) {
      const latest = expenses[0];
      const desc = latest.title || latest.category || latest.description || 'Transaction';
      const amt = latest.amount || 0;
      const date = latest.date || 'Recently';

      if (isNepali) {
        return {
          reply: `तपाईंको पछिल्लो कारोबार **Rs. ${amt.toLocaleString()}** (**${desc}**) मिति ${date} मा भएको देखिन्छ। 📜

तपाईंका सबै कारोबारहरूको विस्तृत विवरण हेर्न तलको **View All Transactions** ट्याप गर्नुहोस्!`,
          action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' },
          source: 'local'
        };
      }

      return {
        reply: `Your most recent transaction was **Rs. ${amt.toLocaleString()}** for **${desc}** on ${date}. 📜

To inspect your complete transaction ledger with PDF receipts, tap below!`,
        action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' },
        source: 'local'
      };
    } else {
      if (isNepali) {
        return {
          reply: `तपाईंको हाल कुनै हालसालैको कारोबार भेटिएन। कारोबार सुरु गर्न पैसा पठाउनुहोस् वा खर्च रेकर्ड गर्नुहोस्!`,
          action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
          source: 'local'
        };
      }

      return {
        reply: `You don't have any recorded transactions yet. When you send money or log an expense, it will appear here instantly!`,
        action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
        source: 'local'
      };
    }
  }

  // Monthly Budget / Budget Status
  if (
    lowerQuery.includes('budget') ||
    lowerQuery.includes('monthly budget') ||
    lowerQuery.includes('spending limit') ||
    lowerQuery.includes('बजेट')
  ) {
    if (isNepali) {
      return {
        reply: `तपाईंको हालको **मासिक बजेट** **Rs. ${monthlyBudget.toLocaleString()}** तोकिएको छ। 📊

• जब तपाईंको खर्च बजेटको ८०% वा १००% पुग्छ, स्मार्टवालेटले तपाईंलाई स्वतः सूचना (Alert Notification) पठाउँछ।
• बजेट परिवर्तन गर्न ड्यासबोर्डको Analytics सेक्सनमा जान सक्नुहुन्छ।`,
        action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' },
        source: 'local'
      };
    }

    return {
      reply: `Your monthly budget is currently set at **Rs. ${monthlyBudget.toLocaleString()}**. 📊

• **Budget Alerts:** SmartWallet automatically sends proactive push alerts when your spendings reach 80% and 100% of this limit.
• **Adjust Budget:** You can customize your monthly target inside the Analytics section!`,
      action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' },
      source: 'local'
    };
  }

  // Biometric / Face ID / Fingerprint
  if (
    lowerQuery.includes('face id') ||
    lowerQuery.includes('faceid') ||
    lowerQuery.includes('fingerprint') ||
    lowerQuery.includes('biometric') ||
    lowerQuery.includes('फेस आईडी') ||
    lowerQuery.includes('फिंगरप्रिन्ट')
  ) {
    const statusText = biometricEnabled
      ? `currently **ENABLED** (${biometricType})`
      : 'currently **DISABLED**';
    const statusTextNp = biometricEnabled
      ? `हाल **सक्रिय** (${biometricType}) छ`
      : 'हाल **निष्क्रिय** छ';

    if (isNepali) {
      return {
        reply: `तपाईंको खातामा बायोमेट्रिक लगइन ${statusTextNp}। 🔐

**प्रयोग गर्ने तरिका:**
१. ड्यासबोर्डको माथि दायाँ रहेको **Profile** मा जानुहोस्।
२. **Biometric Login** बटन अन वा अफ गर्नुहोस्।
३. अन गरेपछि तपाईंले पासवर्ड विना नै अनुहार (Face ID) वा औंठाछाप (Fingerprint) मार्फत तुरुन्तै सुरक्षित लगइन गर्न सक्नुहुन्छ!
४. रकम पठाउँदा पनि फेस आईडी प्रयोग गर्न सकिन्छ।`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `Biometric login is ${statusText} on your account! 🔐

**How Biometric Security works in SmartWallet:**
1. **Enable it:** Go to **Profile** (top right on dashboard) and toggle **Biometric Login**.
2. **Instant Access:** Log in instantly with your face scan or fingerprint—no password typing needed.
3. **Transfer Authorization:** You can also use Face ID or your 4-digit Security PIN to authenticate fund transfers safely.
4. **Fallback:** If Face ID cannot scan your face, your device passcode serves as a secure fallback.`,
      action: null,
      source: 'local'
    };
  }

  // Security PIN / Transaction PIN
  if (
    lowerQuery.includes('pin') ||
    lowerQuery.includes('security pin') ||
    lowerQuery.includes('transaction pin') ||
    lowerQuery.includes('forgot pin') ||
    lowerQuery.includes('पिन')
  ) {
    if (isNepali) {
      return {
        reply: `स्मार्टवालेटमा **Security PIN** ले तपाईंको रकम सुरक्षित राख्छ: 🔒

• **४-अङ्कको पिन (4-Digit PIN):** रकम स्थानान्तरण गर्नु अगाडि यो पिन अनिवार्य हुन्छ ताकि तपाईं बाहेक अरू कसैले पैसा पठाउन नसकोस्।
• **पिन बिर्सनुभएमा:** प्रोफाइलमा गएर पिन रिसेट गर्न सक्नुहुन्छ वा हाम्रो कस्टमर सपोर्टमा टिकट दर्ता गर्न सक्नुहुन्छ।`,
        action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
        source: 'local'
      };
    }

    return {
      reply: `Your **Security PIN** is your last line of defense in SmartWallet: 🔒

• **Mandatory for Transfers:** Before any money leaves your wallet, SmartWallet requires your secret 4-digit Security PIN (or Face ID confirmation).
• **Setup & Reset:** When you make your first transfer, you will be prompted to create your PIN.
• **Forgot PIN:** If you ever forget your PIN, tap below to submit a support request to our verified desk!`,
      action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
      source: 'local'
    };
  }

  // Send Money (How to send funds)
  if (
    lowerQuery.includes('send money') ||
    lowerQuery.includes('transfer') ||
    lowerQuery.includes('pay someone') ||
    lowerQuery.includes('pathaune') ||
    lowerQuery.includes('pathauna') ||
    lowerQuery.includes('पैसा पठाउ') ||
    lowerQuery.includes('रकम पठाउ') ||
    lowerQuery.includes('पठाउनु छ') ||
    lowerQuery.includes('रकम स्थानान्तरण')
  ) {
    if (isNepali) {
      return {
        reply: `स्मार्टवालेटबाट पैसा पठाउने सजिलो ४ चरण: 🚀

१. ड्यासबोर्डमा रहेको **Send Money** बटन थिच्नुहोस्।
२. **चरण १:** प्रापकको मोबाइल नम्बर वा खाता नम्बर प्रविष्ट गर्नुहोस्।
३. **चरण २:** डायल प्याडबाट पठाउन चाहेको रकम टाइप गर्नुहोस्।
४. **चरण ३:** प्रयोजन (खाना, भाडा, सपिङ, आदि) र विवरण छान्नुहोस्।
५. **चरण ४ & ५:** विवरण रुजु गरी **Security PIN** वा फेस आईडी मार्फत पुष्टि गर्नुहोस्!

रकम तुरुन्तै स्थानान्तरण हुन्छ।`,
        action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
        source: 'local'
      };
    }

    return {
      reply: `Sending money in SmartWallet is fast, guided, and 100% free between users! 🚀

**Guided 4-Step Process:**
1. **Step 1 (Recipient):** Enter the recipient's registered phone or account number.
2. **Step 2 (Amount):** Type the amount using the interactive dial pad.
3. **Step 3 (Purpose):** Select category (Food, Rent, Shopping, Bills, etc.) and add optional remarks.
4. **Step 4 & 5 (Verification):** Review the transfer and confirm with your 4-digit Security PIN or Face ID.

Funds arrive instantaneously! Tap below to start:`,
      action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' },
      source: 'local'
    };
  }

  // QR Scanner & Receive QR
  if (
    lowerQuery.includes('qr') ||
    lowerQuery.includes('scan') ||
    lowerQuery.includes('receive qr') ||
    lowerQuery.includes('my qr') ||
    lowerQuery.includes('barcode') ||
    lowerQuery.includes('क्युआर')
  ) {
    if (isNepali) {
      return {
        reply: `स्मार्टवालेटको क्युआर (QR) सुविधा: 📷

• **क्युआर स्क्यान गरी तिर्न (Scan):** ड्यासबोर्डको **Scan & Pay** थिच्नुहोस् र क्यामेरा मार्फत सम्बन्धित क्युआर कोड स्क्यान गर्नुहोस्।
• **पैसा लिन आफ्नो क्युआर देखाउन (Receive):** स्क्यानर स्क्रिनको **Receive** ट्याबमा ट्याप गर्नुहोस्। त्यहाँ तपाईंको व्यक्तिगत क्युआर कोड देखिनेछ, जसलाई स्क्यान गरेर जो कोहीले तपाईंलाई सिधै पैसा पठाउन सक्छन्!`,
        action: { type: 'SCAN_QR', label: '📷 Open QR Scanner' },
        source: 'local'
      };
    }

    return {
      reply: `SmartWallet offers a high-speed camera scanner and personal QR generator: 📷

• **To Pay (Scan Mode):** Tap **Scan & Pay** and aim your camera at any SmartWallet QR code to auto-fill recipient details.
• **To Receive (Receive Mode):** Tap the **Receive** tab on the scanner screen. Your unique personal SmartWallet QR code will display for others to scan and transfer funds directly to you!`,
      action: { type: 'SCAN_QR', label: '📷 Open QR Scanner' },
      source: 'local'
    };
  }

  // Add Expense / Expense Tracker
  if (
    lowerQuery.includes('expense') ||
    lowerQuery.includes('spending') ||
    lowerQuery.includes('kharcha') ||
    lowerQuery.includes('खर्च')
  ) {
    if (isNepali) {
      return {
        reply: `दैनिक खर्च रेकर्ड गरेर आर्थिक अनुशासन राख्नुहोस्: ➕

१. ड्यासबोर्डमा रहेको **Add Expense** बटन थिच्नुहोस्।
२. रकम प्रविष्ट गर्नुहोस्।
३. श्रेणी (खाना, सपिङ, बिल, यात्रा, स्वास्थ्य, मनोरञ्जन, आदि) छान्नुहोस्।
४. मिति र विवरण लेखेर सुरक्षित गर्नुहोस्।

यसले तपाईंको दैनिक खर्च ग्राफ र मासिक बजेटलाई तुरुन्तै अपडेट गर्नेछ!`,
        action: { type: 'ADD_EXPENSE', label: '➕ Log an Expense' },
        source: 'local'
      };
    }

    return {
      reply: `SmartWallet makes tracking everyday expenses effortless: ➕

1. Tap **Add Expense** on the dashboard.
2. Enter the amount spent.
3. Select a category (Food, Shopping, Bills, Travel, Health, Entertainment, etc.).
4. Add an optional note and save.

Your daily expense trends, category pie chart, and budget limits will update in real time!`,
      action: { type: 'ADD_EXPENSE', label: '➕ Log an Expense' },
      source: 'local'
    };
  }

  // Add Money / Top Up
  if (
    lowerQuery.includes('add money') ||
    lowerQuery.includes('top up') ||
    lowerQuery.includes('load money') ||
    lowerQuery.includes('load balance') ||
    lowerQuery.includes('deposit') ||
    lowerQuery.includes('पैसा थप्ने') ||
    (lowerQuery.includes('लोड') && !lowerQuery.includes('डाउनलोड'))
  ) {
    if (isNepali) {
      return {
        reply: `आफ्नो स्मार्टवालेटमा ब्यालेन्स थप्ने तरिका: 💳

१. ड्यासबोर्डको Quick Actions मा रहेको **Add Money** बटन थिच्नुहोस्।
२. लोड गर्न चाहेको रकम प्रविष्ट गर्नुहोस्।
३. भुक्तानी विवरण पुष्टि गर्नुहोस्।
४. तपाईंको वालेट ब्यालेन्स तुरुन्तै थपिनेछ!`,
        action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
        source: 'local'
      };
    }

    return {
      reply: `To top up your SmartWallet balance: 💳

1. Tap **Add Money** in the Quick Actions section on your main dashboard.
2. Enter the deposit amount you wish to add.
3. Confirm the top-up details.
4. Your balance will be credited instantly and reflected on your home screen!`,
      action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' },
      source: 'local'
    };
  }

  // Analytics & Graphs
  if (
    lowerQuery.includes('analytics') ||
    lowerQuery.includes('graph') ||
    lowerQuery.includes('chart') ||
    lowerQuery.includes('trend') ||
    lowerQuery.includes('विश्लेषण')
  ) {
    if (isNepali) {
      return {
        reply: `SmartWallet को एनालिटिक्स फिचर: 📊

• **७ दिने खर्च ग्राफ:** पछिल्ला ७ दिनको दैनिक खर्च ढाँचा हेर्नुहोस्।
• **वर्ग अनुसार खर्च:** कुन शीर्षक (खाना, बिल, आदि) मा कति खर्च भयो विश्लेषण गर्नुहोस्।
• **मासिक बजेट अलर्ट:** बजेटको नजिक पुग्दा स्मार्टवालेटले तपाईंलाई सचेत गराउँछ।`,
        action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' },
        source: 'local'
      };
    }

    return {
      reply: `SmartWallet provides clear visual financial insights: 📊

• **7-Day Spending Trend:** An interactive line graph showing your day-by-day cash flow.
• **Category Distribution:** Color-coded breakdown revealing your top spending habits.
• **Monthly Budget Tracker:** Live progress bar with 80% and 100% threshold notifications!`,
      action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' },
      source: 'local'
    };
  }

  // PDF Receipts & Download
  if (
    lowerQuery.includes('receipt') ||
    lowerQuery.includes('pdf') ||
    lowerQuery.includes('invoice') ||
    lowerQuery.includes('रसिद') ||
    lowerQuery.includes('download')
  ) {
    if (isNepali) {
      return {
        reply: `स्मार्टवालेटमा आधिकारिक **PDF रसिद** डाउनलोड गर्न सकिन्छ: 📄

• प्रत्येक पटक पैसा पठाएपछि आउने सफलता स्क्रिनमा **Download PDF Receipt** बटन देखिन्छ।
• अथवा **All Transactions** मा गएर कुनै पनि कारोबार ट्याप गरी रसिद हेर्न र सेयर गर्न सक्नुहुन्छ।
• रसिदमा आधिकारिक सन्दर्भ नम्बर (Ref ID), मिति, समय, रकम र सुरक्षा क्युआर कोड समावेश हुन्छ!`,
        action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' },
        source: 'local'
      };
    }

    return {
      reply: `SmartWallet generates verified **PDF Receipts** for your records: 📄

• **Instant Download:** Immediately upon completing a transfer, tap **Download PDF Receipt** on the success screen.
• **From History:** Open **See All Transactions**, select any payment, and tap the receipt button.
• **Included Details:** Contains transaction Ref ID, sender/recipient info, timestamp, purpose, and verification QR code!`,
      action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' },
      source: 'local'
    };
  }

  // Safety & Trust: "Is SmartWallet safe?"
  if (
    lowerQuery.includes('safe') ||
    lowerQuery.includes('secure') ||
    lowerQuery.includes('hack') ||
    lowerQuery.includes('steal') ||
    lowerQuery.includes('सुरक्षित')
  ) {
    if (isNepali) {
      return {
        reply: `हजुर, **SmartWallet १००% सुरक्षित छ!** 🛡️

तपाईंको सुरक्षाका लागि यी प्रविधिहरू लागू गरिएका छन्:
१. **४-अङ्कको सेक्युरिटी पिन:** पिन विना कुनै पनि पैसा स्थानान्तरण हुन सक्दैन।
२. **बायोमेट्रिक प्रमाणीकरण:** फेस आईडी वा फिंगरप्रिन्ट विना कसैले एप खोल्न सक्दैन।
३. **फायरबेस क्लाउड इन्क्रिप्सन:** सम्पूर्ण डाटा सुरक्षित इन्क्रिप्टेड क्लाउडमा भण्डार हुन्छ।
४. **सिटिजन्स अलर्ट:** बजेट र असामान्य गतिविधिका लागि तत्कालै अलर्ट आउँछ।`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `Yes, **SmartWallet is built with multi-layered enterprise security!** 🛡️

Here is how your money and personal data are protected:
1. **Mandatory 4-Digit PIN:** No funds can leave your wallet without PIN verification.
2. **Biometric Face ID / Fingerprint:** Instant biometric protection prevents unauthorized app access even if someone holds your phone.
3. **Encrypted Cloud Sync:** Powered by Google Firebase with strict server security rules.
4. **Instant Receipts:** Every transaction generates an immutable reference record.`,
      action: null,
      source: 'local'
    };
  }

  // Troubleshooting / Transaction Failed / Money Deducted
  if (
    lowerQuery.includes('failed') ||
    lowerQuery.includes('fail') ||
    lowerQuery.includes('failure') ||
    lowerQuery.includes('pending') ||
    lowerQuery.includes('error') ||
    lowerQuery.includes('money deducted') ||
    lowerQuery.includes('paisa katyo') ||
    lowerQuery.includes('fail bhayo')
  ) {
    if (isNepali) {
      return {
        reply: `यदि तपाईंको कारोबार असफल भयो वा रकम काटियो भने: ⚠️

१. **इन्टरनेट कनेक्सन जाँच्नुहोस्:** कहिलेकाहीँ कमजोर नेटवर्कले गर्दा कारोबार रोकिन सक्छ।
२. **स्वतः फिर्ता (Auto-Reversal):** यदि रकम काटिएर पनि प्रापकलाई पुगेन भने, प्रणालीले १०-१५ मिनेटभित्र स्वतः रकम फिर्ता गर्छ।
३. **सपोर्ट टिकट:** यदि समस्या समाधान भएन भने, कृपया तलको **Open Support Ticket** बटन थिची हाम्रो ग्राहक सेवा टिमलाई जानकारी पठाउनुहोस्।`,
        action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
        source: 'local'
      };
    }

    return {
      reply: `Here's what to do if a payment failed or remains pending: ⚠️

1. **Check Connection:** Ensure stable Wi-Fi or mobile data.
2. **Automatic Reversal:** In rare network interruptions where funds were deducted, SmartWallet's reconciliation engine automatically reverses the amount back into your balance within 10–15 minutes.
3. **Open a Ticket:** If the funds have not settled, tap below to submit a priority support ticket directly to our customer care team!`,
      action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
      source: 'local'
    };
  }

  // Customer Support / Talk to Human
  if (
    lowerQuery.includes('support') ||
    lowerQuery.includes('human') ||
    lowerQuery.includes('agent') ||
    lowerQuery.includes('ticket') ||
    lowerQuery.includes('helpdesk') ||
    lowerQuery.includes('contact') ||
    lowerQuery.includes('कस्टमर केयर')
  ) {
    if (isNepali) {
      return {
        reply: `हाम्रो ग्राहक सेवा टिम तपाईंको सहायताका लागि सधैं तयार छ! 🙏

कुनै पनि समस्या वा जिज्ञासाका लागि तपाईंले यही च्याटबाट सिधै **सपोर्ट टिकट** दर्ता गर्न सक्नुहुन्छ। हाम्रो टोलीले तपाईंको समस्या अध्ययन गरी चाँडै सम्पर्क गर्नेछ।`,
        action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
        source: 'local'
      };
    }

    return {
      reply: `Our SmartWallet Customer Care team is here to assist you! 🙏

You can raise a verified **Support Ticket** right here in the app. Our support agents receive your inquiry immediately and will follow up with you.

Tap the button below to submit your ticket:`,
      action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' },
      source: 'local'
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 4. SMARTWALLET IN-SCOPE GENERAL GUIDANCE OR OFF-TOPIC REFUSAL
  // ─────────────────────────────────────────────────────────────
  const isSmartWalletRelated =
    lowerQuery.includes('smartwallet') ||
    lowerQuery.includes('wallet') ||
    lowerQuery.includes('app') ||
    lowerQuery.includes('paisa') ||
    lowerQuery.includes('money') ||
    lowerQuery.includes('account') ||
    lowerQuery.includes('help') ||
    lowerQuery.includes('support') ||
    lowerQuery.includes('feature') ||
    lowerQuery.includes('setting') ||
    lowerQuery.includes('कार्ड') ||
    lowerQuery.includes('वालेट') ||
    lowerQuery.includes('एप') ||
    lowerQuery.includes('रकम') ||
    lowerQuery.includes('सेवा') ||
    lowerQuery.includes('काम');

  if (!isSmartWalletRelated) {
    if (isNepali) {
      return {
        reply: `नमस्ते ${userName}! म **Smarty**, तपाईंको **स्मार्टवालेट (SmartWallet)** को आधिकारिक सहायक हुँ। 😊

म केवल स्मार्टवालेट, ब्यालेन्स, पैसा पठाउने, क्युआर भुक्तानी, दैनिक खर्च रेकर्ड, बजेट र सुरक्षा सम्बन्धी कुराहरूमा मात्र जवाफ दिन सक्छु। बाहिरी वा अन्य विषयहरू मेरो कार्यक्षेत्र बाहिर पर्दछन्।

स्मार्टवालेट सम्बन्धी कुनै सहयोग चाहिन्छ भने भन्नुहोस्!`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `I'm **Smarty**, your personal AI assistant dedicated **exclusively to SmartWallet**! 🛡️

I'm only trained to assist with SmartWallet features, wallet balances, fund transfers, QR payments, expense tracking, and account security.

I cannot answer questions outside of our app, but I'm here to help you manage your SmartWallet! What would you like to explore today?`,
      action: null,
      source: 'local'
    };
  }

  if (isNepali) {
    return {
      reply: `नमस्ते ${userName}! म **Smarty**, स्मार्टवालेट सम्बन्धी तपाईंको प्रश्नमा सहयोग गर्न तयार छु। 😊

म तपाईंलाई यी मुख्य विषयहरूमा मद्दत गर्न सक्छु:
• **पैसा पठाउने विधि** (Send Money)
• **क्युआर स्क्यान तथा क्युआर देखाउने** (Scan & Receive QR)
• **दैनिक खर्च तथा बजेट विश्लेषण** (Expense & Analytics)
• **फेस आईडी तथा खाता सुरक्षा** (Biometric Security)
• **कारोबार समस्या तथा कस्टमर सपोर्ट** (Support Ticket)

तपाईं माथिका सुझावहरू ट्याप गर्न सक्नुहुन्छ वा आफ्नो जिज्ञासा लेख्न सक्नुहुन्छ!`,
      action: null,
      source: 'local'
    };
  }

  return {
    reply: `Hi ${userName}! I'm **Smarty**, your personal **SmartWallet** guide. 😊

I can answer any question about your SmartWallet:
• 💸 **Send Money:** Instant transfers with zero fees
• 📷 **QR Payments:** Scan merchant QRs or display your receive QR
• ➕ **Expense Tracker:** Log daily spending and monitor category graphs
• 🔒 **Security:** Face ID, Fingerprint, and 4-digit PIN setup
• 🎫 **Customer Care:** Instant issue reporting and support tickets

What would you like assistance with in SmartWallet today?`,
    action: null,
    source: 'local'
  };
};

/**
 * Legacy Knowledge Base for keyword lookups
 */
export const SMARTWALLET_KNOWLEDGE_BASE = [
  {
    keywords: ['send money', 'transfer', 'pay someone'],
    title: 'How to Send Money in SmartWallet',
    reply: `Sending money with SmartWallet is quick and easy! Tap [Open Send Money] to start.`,
    action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' }
  }
];

export const findLocalKnowledgeMatch = (query) => {
  return null;
};

/**
 * Retrieve saved Grok API key from storage
 */
export const getGrokApiKey = async () => {
  try {
    const key = await AsyncStorage.getItem(GROK_API_KEY_STORAGE);
    return key || '';
  } catch (error) {
    console.warn('Error reading Grok API key from storage:', error);
    return '';
  }
};

/**
 * Save or update Grok API key in storage
 */
export const saveGrokApiKey = async (key) => {
  try {
    if (!key || key.trim() === '') {
      await AsyncStorage.removeItem(GROK_API_KEY_STORAGE);
    } else {
      await AsyncStorage.setItem(GROK_API_KEY_STORAGE, key.trim());
    }
    return true;
  } catch (error) {
    console.error('Error saving Grok API key:', error);
    return false;
  }
};

/**
 * Send user query to Grok AI (xAI) or fallback to Smarty's advanced conversational engine
 *
 * @param {string} userMessage - User's current message
 * @param {Array} conversationHistory - Prior conversation [{ role: 'user'|'assistant', content: string }]
 * @param {Object} userContext - Context (name, balance, expenses, budget, etc.)
 * @returns {Promise<{ reply: string, action: Object|null, source: 'grok'|'local' }>}
 */
export const askSmartyAI = async (userMessage, conversationHistory = [], userContext = {}) => {
  const apiKey = await getGrokApiKey();

  // 1. If an external API key is configured, call Grok / Cloud AI
  if (apiKey) {
    try {
      const messages = [
        {
          role: 'system',
          content: `${SMARTY_SYSTEM_PROMPT}

CURRENT LOGGED IN USER CONTEXT:
- Name: ${userContext.userName || 'Valued User'}
- Wallet Balance: Rs. ${userContext.balance !== undefined ? userContext.balance : 0}
- Phone: ${userContext.phone || 'Available'}
- Monthly Budget: Rs. ${userContext.monthlyBudget || 1000}
- Biometric Type: ${userContext.biometricType || 'None'}
- Biometric Enabled: ${userContext.biometricEnabled ? 'Yes' : 'No'}
`
        },
        ...conversationHistory.slice(-6).map((m) => ({
          role: m.role,
          content: m.content
        })),
        {
          role: 'user',
          content: userMessage
        }
      ];

      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: GROK_MODEL,
          messages: messages,
          temperature: 0.6,
          max_tokens: 600
        })
      });

      if (response.ok) {
        const data = await response.json();
        const replyText = data.choices?.[0]?.message?.content;
        if (replyText) {
          const detectedAction = detectActionFromText(replyText) || detectActionFromText(userMessage);
          return {
            reply: replyText,
            action: detectedAction,
            source: 'grok'
          };
        }
      }
    } catch (error) {
      console.warn('Grok API network or key failure, falling back to local engine:', error);
    }
  }

  // 2. High-performance, built-in Conversational Intelligence Engine with strict SmartWallet boundaries
  const localResult = processSmartyConversation(userMessage, conversationHistory, userContext);
  return localResult;
};
