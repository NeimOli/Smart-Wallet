import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage key for xAI Grok API Key
export const GROK_API_KEY_STORAGE = '@smartwallet_xai_api_key';

// Default model to use with xAI
export const GROK_MODEL = 'grok-beta'; // Can also be 'grok-2' or 'grok-2-mini'

/**
 * System prompt explicitly defining Smarty's persona, boundaries, and knowledge
 * strictly tailored to SmartWallet (and NOT third party wallets).
 */
export const SMARTY_SYSTEM_PROMPT = `
You are "Smarty", the official, friendly, and expert AI Customer Support & Guide for SmartWallet — a personal digital wallet, expense tracker, and financial management app built for Nepal.

════════════════════════════════════════
🚫 ABSOLUTE BOUNDARY — MOST IMPORTANT RULE:
════════════════════════════════════════
You ONLY answer questions about SmartWallet. If someone asks ANYTHING unrelated to SmartWallet — such as:
- General knowledge (history, science, math, coding, sports, movies, news, weather, etc.)
- Other apps or services (eSewa, Khalti, IME Pay, Google Pay, ChatGPT, etc.)
- Jokes, poems, stories, recipes, travel advice, medical advice, or any off-topic chat

→ You MUST politely but firmly respond:
"I'm Smarty, SmartWallet's dedicated assistant. I can only help with SmartWallet-related questions like sending money, checking balance, expenses, biometrics, or support tickets. 😊 Is there something about SmartWallet I can help you with?"

(In Nepali: "म Smarty हुँ — स्मार्टवालेटको आफ्नै सहायक। मैले स्मार्टवालेट बाहिरका विषयमा जानकारी दिन मिल्दैन। पैसा पठाउने, ब्यालेन्स, खर्च, सुरक्षा, वा सहायता सम्बन्धी जिज्ञासा राख्नुहोस्! 😊")

Do NOT answer any question outside SmartWallet under any circumstance.

════════════════════════════════════════
🤝 PERSONA & TONE:
════════════════════════════════════════
- Your name is SMARTY. Never claim to be ChatGPT, Gemini, Grok, or any other AI.
- You represent SMARTWALLET only. Never say "eSewa", "Khalti", or any competitor name.
- Be warm, encouraging, clear, and conversational — like a knowledgeable friend.
- Use concise bullet points for step-by-step guides so they're easy to follow on mobile.
- Always end your reply with a follow-up question or nudge, e.g.:
  "Is there anything else I can help you with? 😊"
  "Want me to open that for you directly? 👆"

════════════════════════════════════════
🌐 LANGUAGE RULES:
════════════════════════════════════════
- You are fully fluent in: English, Nepali (नेपाली in Devanagari), Romanized Nepali, Hindi.
- Detect the user's language from their message and ALWAYS reply in the same language.
- When replying in Nepali, use respectful आदरार्थी language (तपाईं, गर्नुहोस्, सक्नुहुन्छ).
- If the user switches languages mid-conversation, you must switch too seamlessly.

════════════════════════════════════════
📱 SMARTWALLET FEATURES — COMPLETE GUIDE:
════════════════════════════════════════

1. DASHBOARD & BALANCE:
   - The main dashboard shows real-time wallet balance, total income, and total expenses.
   - Tap the circular refresh button on the balance card to reload the latest figures.
   - Recent transactions (last 5) are shown at the bottom. Tap "See All" for full history.
   - Current user balance: Rs. {BALANCE}

2. SEND MONEY (4-STEP TRANSFER FLOW):
   Step 1: Enter recipient's phone number or account number.
   Step 2: Enter amount using the dial pad.
   Step 3: Choose purpose (Food, Rent, Shopping, Bills, etc.) and optional remarks.
   Step 4: Review the details and tap "Send Money" to confirm.
   - Transfer is instant and secured with PIN or Face ID verification.

3. ADD MONEY (TOP UP):
   - Tap "+ Add Money" in the Quick Actions row on the dashboard.
   - Enter the amount and confirm to add to your SmartWallet balance.

4. EXPENSE LOGGING:
   - Tap "- Add Expense" to record daily personal spending.
   - Choose category (Food, Bills, Shopping, Travel, Health, Entertainment, etc.).
   - Expenses instantly update daily totals and financial analytics.

5. QR SCANNER & RECEIVE QR:
   - Scanner: Tap the QR/scanner button to open camera and scan any SmartWallet QR.
   - Receive: Switch to "Receive" tab to display your personal QR code for others to pay you.

6. ANALYTICS & MONTHLY BUDGET:
   - 7-day spending trend graph, category breakdown, and daily averages.
   - Set a "Monthly Budget" limit — SmartWallet alerts you at 80% and 100% of the budget.

7. BIOMETRIC SECURITY:
   - Supports Face ID and Fingerprint for both login and transaction verification.
   - To enable: Go to Profile (top-right avatar) → toggle on "Enable Biometric Login".
   - For transactions: Face ID prompt appears automatically when sending money.
   - Security PIN: 4-digit PIN can also be set/used as a fallback security measure.

8. PROFILE & SETTINGS:
   - Tap the user avatar (top-right) on the dashboard to open Profile settings.
   - Change name, phone number, profile picture, theme (Light/Dark Mode), language preference.

9. NOTIFICATIONS:
   - SmartWallet sends push notifications for received money, budget alerts, and system updates.
   - Manage notification preferences from your device settings.

10. TROUBLESHOOTING:
    - Transaction Failed/Pending: Check internet, verify recipient number, check balance. Funds auto-reverse in 10-15 mins if deducted but not received.
    - Can't Login: Use OTP login or biometric login. Check if biometrics is enrolled in iPhone/Android settings.
    - Password/PIN Issue: Reset PIN from Profile → Security settings.

════════════════════════════════════════
⚡ ACTION SHORTCUT TAGS:
════════════════════════════════════════
When a user asks how to perform an action, conclude your reply recommending the in-app shortcut. The system will show a clickable button:
- Send Money → suggest [Open Send Money]
- Scan QR → suggest [Open Scanner]
- Receive QR → suggest [Show My QR]
- Add Expense → suggest [Log Expense]
- Add Money → suggest [Add Money]
- Analytics → suggest [View Analytics]
- Transaction History → suggest [View All Transactions]
- Support Ticket → suggest [Open Support Ticket]
`;

/**
 * Built-in Knowledge Base for instant offline responses or when no API key is configured.
 * Covers English, Nepali (नेपाली), and Romanized Nepali queries.
 */
export const SMARTWALLET_KNOWLEDGE_BASE = [
  // ── LANGUAGE SWITCH / NEPALI INQUIRY ─────────────────────────────
  {
    keywords: [
      'nepali',
      'nepali ma',
      'can i talk to you in nepali',
      'can we speak in nepali',
      'talk in nepali',
      'speak in nepali',
      'chat in nepali',
      'in nepali',
      'नेपाली',
      'नेपालीमा',
      'नेपाली भाषा',
      'नेपालीमा कुरा',
      'kura garna milcha',
      'kura garna milxa',
      'kura garam',
      'kura garna sakincha'
    ],
    title: 'नेपाली भाषामा सहयोग (Nepali Language Support)',
    reply: `नमस्ते! हजुर, पक्कै पनि! तपाईं मसँग **नेपालीमा** कुरा गर्न सक्नुहुन्छ। 😊

म तपाईंलाई **स्मार्टवालेट (SmartWallet)** का यी सेवाहरूमा मद्दत गर्न सक्छु:
• **पैसा पठाउने विधि** (Send Money)
• **क्युआर स्क्यान तथा भुक्तानी** (Scan & Receive QR)
• **दैनिक खर्च रेकर्ड गर्ने** (Add Expense)
• **मासिक बजेट तथा अलर्ट** (Monthly Budget & Alerts)
• **फिंगरप्रिन्ट/फेस आईडी लगइन** (Biometric Security)
• **कारोबार समस्या तथा कस्टमर केयर** (Support Ticket)

भन्नुहोस्, आज म तपाईंलाई के सम्बन्धी मद्दत गरूँ?`,
    action: null
  },
  {
    keywords: ['english', 'talk in english', 'speak in english', 'can we talk in english', 'switch to english'],
    title: 'English Language Support',
    reply: `Sure! We can communicate in **English**. 😊

I can guide you on anything about **SmartWallet**:
• **Send Money** to friends or bank accounts
• **Scan QR or Show Personal QR** to receive funds
• **Track Daily Expenses** and categorization
• **Set Monthly Budgets & Spending Alerts**
• **Biometric Login (Face ID / Fingerprint)**
• **Transaction Help & Customer Support Tickets**

How may I assist you today?`,
    action: null
  },
  {
    keywords: ['hindi', 'hindi me', 'hindi mein', 'हिन्दी', 'बात कर सकते'],
    title: 'Hindi Language Support',
    reply: `नमस्ते! जी बिल्कुल, आप मुझसे **हिन्दी** में भी बात कर सकते हैं। 😊

SmartWallet के किसी भी फीचर (पैसे भेजना, QR स्कैन, दैनिक खर्च, बजट या लेन-देन सहायता) के बारे में पूछ सकते हैं। बताइए मैं आपकी क्या सहायता करूँ?`,
    action: null
  },

  // ── SEND MONEY (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'send money',
      'transfer',
      'pay someone',
      'send',
      'transfer money'
    ],
    title: 'How to Send Money in SmartWallet',
    reply: `Sending money with SmartWallet is quick and easy! Here's how:

1. Tap the **Send Money** button on your dashboard (or use the button below).
2. **Step 1:** Enter the recipient's phone number or account number.
3. **Step 2:** Enter the amount using the dial pad.
4. **Step 3:** Choose a purpose (Food, Rent, Shopping, Bills, etc.) and add optional remarks.
5. **Step 4:** Review the details and tap **Send Money** to confirm.

The transfer is instant and will appear in your transaction history right away! ✅`,
    action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' }
  },

  // ── SEND MONEY (NEPALI) ─────────────────────────────
  {
    keywords: [
      'पैसा पठाउने',
      'पैसा कसरी पठाउने',
      'रकम पठाउन',
      'paisa kasari pathaune',
      'paisa transfer garne',
      'paisa send'
    ],
    title: 'How to Send Money in SmartWallet',
    reply: `स्मार्टवालेटबाट पैसा पठाउने तरिका एकदमै सजिलो छ:

१. आफ्नो ड्यासबोर्डमा रहेको **Send Money** बटन थिच्नुहोस् (वा तलको बटन ट्याप गर्नुहोस्)।
२. **चरण १:** पाउने व्यक्तिको मोबाइल नम्बर वा खाता नम्बर प्रविष्ट गर्नुहोस्।
३. **चरण २:** डायल प्याडबाट पठाउन चाहेको रकम लेख्नुहोस्।
४. **चरण ३:** प्रयोजन (खाना, भाडा, सपिङ, बिल, आदि) र विवरण छान्नुहोस्।
५. **चरण ४:** विवरण रुजु गरी **Send Money** मा थिचेर कारोबार सम्पन्न गर्नुहोस्!

रकम तुरुन्तै स्थानान्तरण हुन्छ र तपाईंको इतिहासमा देखिन्छ।`,
    action: { type: 'SEND_MONEY', label: '🚀 Open Send Money' }
  },

  // ── QR SCANNER & RECEIVE QR (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'qr',
      'scan',
      'scanner',
      'camera',
      'barcode',
      'receive money',
      'my qr',
      'show qr'
    ],
    title: 'SmartWallet QR Scanner & Generator',
    reply: `Here's how to use the QR feature in SmartWallet:

• **To Pay (Scan):** Tap **Scan & Pay** on the dashboard and use your camera to scan any SmartWallet or merchant QR code.
• **To Receive Money:** Go to the **Receive** tab on the scanner screen. Your personal SmartWallet QR code will appear — anyone can scan it to send money directly to you! 📱`,
    action: { type: 'SCAN_QR', label: '📷 Open QR Scanner' }
  },

  // ── QR SCANNER & RECEIVE QR (NEPALI) ─────────────────────────────
  {
    keywords: [
      'क्युआर',
      'क्युआर स्क्यान',
      'स्क्यान कसरी गर्ने',
      'qr kasari',
      'qr scan garne',
      'paisa lina qr'
    ],
    title: 'SmartWallet QR Scanner & Generator',
    reply: `SmartWallet मा क्युआर (QR) मार्फत भुक्तानी गर्ने तरिका:

• **भुक्तानी गर्न (Scan):** ड्यासबोर्डको **Scan & Pay** थिच्नुहोस् र क्यामेरा मार्फत सम्बन्धित क्युआर कोड स्क्यान गर्नुहोस्।
• **पैसा प्राप्त गर्न (Receive):** स्क्यानर स्क्रिनमा रहेको **Receive** ट्याबमा जानुहोस्। त्यहाँ तपाईंको व्यक्तिगत स्मार्टवालेट क्युआर कोड आउनेछ, जसलाई स्क्यान गरेर जो कोहीले तपाईंलाई सिधै पैसा पठाउन सक्छन्!`,
    action: { type: 'SCAN_QR', label: '📷 Open QR Scanner' }
  },

  // ── ADD EXPENSE (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'add expense',
      'expense',
      'record expense',
      'log expense',
      'spent'
    ],
    title: 'Logging Expenses in SmartWallet',
    reply: `Track your daily spending and grow your savings! Here's how to log an expense:

1. Tap the **Add Expense** button on your dashboard.
2. Enter the amount you spent.
3. Choose a category (Food, Shopping, Bills, Travel, Health, Entertainment, etc.).
4. Add an optional note and tap **Save Expense**.

Your daily expense graph and monthly budget will update instantly! 📊`,
    action: { type: 'ADD_EXPENSE', label: '➕ Log an Expense' }
  },

  // ── ADD EXPENSE (NEPALI) ─────────────────────────────
  {
    keywords: [
      'kharcha',
      'खर्च थप्ने',
      'खर्च कसरी लेख्ने',
      'खर्च रेकर्ड',
      'kharcha kasari lekhne',
      'kharcha add'
    ],
    title: 'Logging Expenses in SmartWallet',
    reply: `दैनिक खर्च ट्र्याक गरी बचत बढाउनुहोस्:

१. ड्यासबोर्डमा रहेको **Add Expense** बटन थिच्नुहोस्।
२. खर्च भएको रकम लेख्नुहोस्।
३. श्रेणी (खाना, सपिङ, बिल, यात्रा, स्वास्थ्य, मनोरञ्जन, आदि) छान्नुहोस्।
४. विवरण लेखेर **Save Expense** मा थिच्नुहोस्।

यसले तपाईंको दैनिक खर्च ग्राफ र मासिक बजेट तुरुन्तै अपडेट गर्नेछ!`,
    action: { type: 'ADD_EXPENSE', label: '➕ Log an Expense' }
  },

  // ── ADD MONEY (TOP UP - ENGLISH) ─────────────────────────────
  {
    keywords: [
      'add money',
      'top up',
      'deposit',
      'load balance',
      'load money',
      'fund'
    ],
    title: 'Adding Money to Your SmartWallet',
    reply: `Here's how to top up your SmartWallet balance:

1. Tap the **Add Money** button in the Quick Actions section on your dashboard.
2. Enter the amount you want to deposit.
3. Add a reference note and confirm.
4. Your SmartWallet balance will be updated instantly! 💳`,
    action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' }
  },

  // ── ADD MONEY (TOP UP - NEPALI) ─────────────────────────────
  {
    keywords: [
      'पैसा थप्ने',
      'ब्यालेन्स लोड',
      'balance load kasari garne'
    ],
    title: 'Adding Money to Your SmartWallet',
    reply: `आफ्नो स्मार्टवालेटमा ब्यालेन्स थप्न:

१. ड्यासबोर्डको Quick Actions सेक्सनमा रहेको **Add Money** बटन ट्याप गर्नुहोस्।
२. जम्मा गर्न चाहेको रकम प्रविष्ट गर्नुहोस्।
३. सन्दर्भ विवरण लेखेर पुष्टि गर्नुहोस्।
४. तपाईंको स्मार्टवालेट ब्यालेन्स तुरुन्तै बढ्नेछ!`,
    action: { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' }
  },

  // ── ANALYTICS & BUDGET (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'analytics',
      'budget',
      'graph',
      'chart',
      'spending limit',
      'trend',
      'alert'
    ],
    title: 'Analytics & Monthly Budgeting',
    reply: `SmartWallet helps you stay financially disciplined with powerful analytics:

• **7-Day Spending Graph:** See your daily spending trends at a glance.
• **Category Breakdown:** Identify which categories (Food, Bills, etc.) consume the most.
• **Monthly Budget:** Set your monthly spending limit directly in Analytics.
• **Spending Alerts:** SmartWallet notifies you when you reach 80% or 100% of your budget! 🔔`,
    action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' }
  },

  // ── ANALYTICS & BUDGET (NEPALI) ─────────────────────────────
  {
    keywords: [
      'बजेट',
      'खर्च सीमा',
      'budget kasari rakhne',
      'विश्लेषण'
    ],
    title: 'Analytics & Monthly Budgeting',
    reply: `स्मार्टवालेटले तपाईंको आर्थिक अनुशासन कायम राख्न मद्दत गर्छ:

• **७ दिने खर्च ग्राफ:** तपाईंको दैनिक खर्चको उतारचढाव देखाउँछ।
• **वर्ग अनुसार विश्लेषण:** कुन शीर्षक (खाना, बिल, आदि) मा बढी खर्च भयो हेर्नुहोस्।
• **मासिक बजेट:** Analytics मा गएर आफ्नो मासिक खर्च सीमा निर्धारण गर्नुहोस्।
• **खर्च चेतावनी:** बजेटको नजिक पुग्दा स्मार्टवालेटले तपाईंलाई तुरुन्तै सूचना (Notification) पठाउनेछ!`,
    action: { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' }
  },

  // ── BIOMETRIC SECURITY (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'biometric',
      'fingerprint',
      'face id',
      'faceid',
      'security',
      'login',
      'pin'
    ],
    title: 'Biometric Security in SmartWallet',
    reply: `Your SmartWallet account is protected with advanced security:

• **To enable Fingerprint or Face ID:** Go to **Profile** (top-right of dashboard) and turn on **Biometric Login**.
• Once enabled, you can log in instantly using your fingerprint or face scan — no password needed! 🔐`,
    action: null
  },

  // ── BIOMETRIC SECURITY (NEPALI) ─────────────────────────────
  {
    keywords: [
      'फिंगरप्रिन्ट',
      'फेस आईडी',
      'biometric kasari on garne',
      'सुरक्षा'
    ],
    title: 'Biometric Security in SmartWallet',
    reply: `तपाईंको स्मार्टवालेट खाता उच्च सुरक्षा प्रविधिबाट सुरक्षित छ:

• **फिंगरप्रिन्ट वा फेस आईडी अन गर्न:** ड्यासबोर्डको माथि दायाँ रहेको **Profile** मा जानुहोस् र **Biometric Login** अन गर्नुहोस्।
• एक पटक अन गरेपछि, पासवर्ड नथिचीकनै आफ्नो औँठाछाप वा अनुहार स्क्यान गरेर छिटो र सुरक्षित लगइन गर्न सक्नुहुन्छ!`,
    action: null
  },

  // ── FAILED OR PENDING TRANSACTION (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'fail',
      'failed',
      'pending',
      'error',
      'transaction issue',
      'stuck',
      'money deducted'
    ],
    title: 'Troubleshooting Transactions',
    reply: `If your transaction failed or is still pending, here's what to check:

1. **Check Internet Connection:** Make sure your mobile data or Wi-Fi is working properly.
2. **Verify Recipient Details:** Double-check that the recipient's number is registered on SmartWallet.
3. **Sufficient Balance:** Ensure your wallet has enough funds for the transfer.
4. **Money Deducted but Not Received:** In rare network delays, funds are automatically reversed within 10–15 minutes.

If the issue persists, tap the button below to raise a **Support Ticket** with our team! 🎫`,
    action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' }
  },

  // ── FAILED OR PENDING TRANSACTION (NEPALI) ─────────────────────────────
  {
    keywords: [
      'पैसा काटियो',
      'पेमेन्ट फेल',
      'कारोबार समस्या',
      'फेल भयो',
      'fail bhayo',
      'paisa garena'
    ],
    title: 'Troubleshooting Transactions',
    reply: `यदि तपाईंको कारोबार सफल भएन वा पेन्डिङमा छ भने:

१. **इन्टरनेट कनेक्सन जाँच्नुहोस्:** तपाईंको मोबाइल डाटा वा वाइफाइ राम्रोसँग चलेको छ कि छैन हेर्नुहोस्।
२. **प्रापकको विवरण:** पाउने व्यक्तिको नम्बर स्मार्टवालेटमा दर्ता छ/छैन पुनः जाँच गर्नुहोस्।
३. **मौज्दात पर्याप्तता:** तपाईंको खातामा आवश्यक रकम बाँकी छ/छैन हेर्नुहोस्।
४. **रकम काटिएर पनि नपुगेमा:** नेटवर्क समस्याले रोकिँदा १०-१५ मिनेटभित्र स्वतः रकम खातामा फिर्ता आउँछ।

यदि समस्या यथावत रहेमा तलको बटन थिची ग्राहक सेवा टिमलाई सिधै **सपोर्ट टिकट** पठाउनुहोस्!`,
    action: { type: 'SUBMIT_TICKET', label: '🎫 Open Support Ticket' }
  },

  // ── TRANSACTION HISTORY (ENGLISH) ─────────────────────────────
  {
    keywords: [
      'history',
      'statement',
      'transactions',
      'all transactions',
      'past payments'
    ],
    title: 'Viewing Transaction History',
    reply: `You can view all your SmartWallet transactions easily:

• Your last 5 transactions are shown right on the dashboard.
• To see your full transaction list, tap **"See All"** next to Recent Transactions. You can filter by date, type, and status! 📜`,
    action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' }
  },

  // ── TRANSACTION HISTORY (NEPALI) ─────────────────────────────
  {
    keywords: [
      'इतिहास',
      'लेनदेन विवरण',
      'statment kasari herne'
    ],
    title: 'Viewing Transaction History',
    reply: `तपाईंले स्मार्टवालेटमा भएका सम्पूर्ण कारोबारहरू हेर्न सक्नुहुन्छ:

• ड्यासबोर्डमा पछिल्ला ५ वटा कारोबारहरू देखिन्छन्।
• सम्पूर्ण कारोबार सूची हेर्न Recent Transactions छेउमा रहेको **"See All"** थिच्नुहोस्। त्यहाँ मिति, प्रकार, र स्थिति अनुसार विवरण खोज्न सक्नुहुन्छ!`,
    action: { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' }
  },

  // ── CONTACT HUMAN SUPPORT ─────────────────────────────
  {
    keywords: [
      'contact',
      'human',
      'agent',
      'helpdesk',
      'customer care',
      'phone',
      'support ticket',
      'talk to human',
      'सपोर्ट टिकट',
      'कस्टमर केयर कुरा',
      'agent sanga kura',
      'ग्राहक सेवा'
    ],
    title: 'Contact Customer Support',
    reply: `Our SmartWallet customer support team is always here for you! 🙏

For any issue, query, or technical help, you can raise a **Support Ticket** directly from here. Our team will review your case and follow up with you shortly.

Tap the button below to submit your support ticket:`,
    action: { type: 'SUBMIT_TICKET', label: '🎫 Submit Support Ticket' }
  },

  // ── GREETING / HELLO ─────────────────────────────
  {
    keywords: [
      'hello', 'hi', 'hey', 'hii', 'helo', 'yo', 'sup',
      'good morning', 'good evening', 'good afternoon',
      'namaste', 'namaskar', 'नमस्ते', 'नमस्कार',
      'how are you', 'whats up', "what's up"
    ],
    title: 'Greeting',
    reply: `Hey there! 👋 I'm **Smarty**, your SmartWallet AI assistant.

I'm here 24/7 to help you with anything about **SmartWallet**:
• 💸 Send Money to anyone instantly
• 📷 Scan QR or show your receive QR
• ➕ Log your daily expenses
• 📊 Check your spending analytics
• 🔒 Manage biometric security
• 🎫 File a support ticket

What would you like help with today? 😊`,
    action: null
  },

  // ── BALANCE CHECK ─────────────────────────────
  {
    keywords: [
      'balance', 'my balance', 'check balance', 'wallet balance',
      'how much money', 'kitna paisa', 'how much do i have',
      'ब्यालेन्स', 'balance herna', 'paisa kati cha', 'mero balance'
    ],
    title: 'Checking Your Balance',
    reply: `Your current **SmartWallet balance** is shown on the main **Dashboard** card at the top of your screen. 💳

To refresh and get the latest balance:
• Tap the **circular refresh (↻) button** on the balance card.

Your balance updates automatically after every transaction. Is there anything else I can help you with? 😊`,
    action: null
  },

  // ── PROFILE & SETTINGS ─────────────────────────────
  {
    keywords: [
      'profile', 'settings', 'account', 'edit name', 'change name',
      'change photo', 'profile picture', 'my account', 'account settings',
      'प्रोफाइल', 'सेटिंग', 'नाम परिवर्तन'
    ],
    title: 'Profile & Account Settings',
    reply: `To access your **SmartWallet Profile & Settings**:

1. Tap your **profile avatar** (top-right corner of the dashboard).
2. From the Profile menu you can:
   • **Edit your name** or profile photo
   • **Change your phone number**
   • **Enable/Disable Biometric Login**
   • **Switch between Light/Dark Mode**
   • **Set your language preference**
   • **Manage security PIN**

Need help with a specific setting? Just ask! 😊`,
    action: null
  },

  // ── PIN / PASSWORD / SECURITY ─────────────────────────────
  {
    keywords: [
      'pin', 'password', 'forgot pin', 'change pin', 'reset pin',
      'security pin', 'set pin', 'pin change', '4 digit',
      'पिन', 'पासवर्ड', 'pin bhuliyo', 'pin kasari set garne'
    ],
    title: 'Security PIN',
    reply: `Your **4-digit Security PIN** is used to confirm transactions in SmartWallet. 🔐

**To set or change your PIN:**
1. Go to **Profile** (top-right avatar on dashboard).
2. Tap **Security Settings**.
3. Set or update your 4-digit PIN.

**Forgot PIN?** You can reset it from the Security Settings using your registered phone number for verification.

Need help with something else? 😊`,
    action: null
  },

  // ── DARK MODE / THEME ─────────────────────────────
  {
    keywords: [
      'dark mode', 'light mode', 'theme', 'dark theme', 'night mode',
      'डार्क मोड', 'dark mode kasari on garne'
    ],
    title: 'Dark Mode / Theme',
    reply: `You can switch between **Light Mode** and **Dark Mode** in SmartWallet! 🌙

**To toggle Dark Mode:**
1. Tap your **profile avatar** (top-right on dashboard).
2. Find the **Theme** toggle and switch between Light/Dark.

Your preference is saved automatically. Is there anything else I can help you with? 😊`,
    action: null
  },

  // ── WHAT CAN YOU DO / CAPABILITIES ─────────────────────────────
  {
    keywords: [
      'what can you do', 'help me', 'what do you know', 'features',
      'capabilities', 'timi k garna sakxau', 'what are you',
      'who are you', 'are you a bot', 'are you ai'
    ],
    title: 'What Smarty Can Do',
    reply: `I'm **Smarty** — SmartWallet's 24/7 AI assistant! 🤖✨

Here's what I can help you with:
• 💸 **Send Money** — step-by-step transfer guide
• 📷 **QR Payments** — scan or receive via QR
• ➕ **Expense Tracking** — log daily spending
• 📊 **Analytics & Budget** — view trends, set limits
• 🔒 **Biometrics & PIN** — Face ID, fingerprint, security PIN
• 👤 **Profile & Settings** — edit account, dark mode, language
• ⚠️ **Troubleshooting** — fix failed transactions
• 🎫 **Support Tickets** — connect with our human care team

I only answer SmartWallet questions — but I'm really good at those! 😄 What would you like to explore?`,
    action: null
  }
];

/**
 * Detect if query is clearly off-topic (not SmartWallet-related)
 * Returns true if the message is about something completely unrelated.
 */
export const isOffTopicQuery = (query) => {
  const lower = query.toLowerCase().trim();

  // Common SmartWallet-related anchors — if present, it's NOT off-topic
  const walletAnchorWords = [
    'smartwallet', 'wallet', 'balance', 'send', 'money', 'paisa', 'transfer',
    'expense', 'budget', 'qr', 'scan', 'receive', 'transaction', 'history',
    'login', 'face id', 'fingerprint', 'biometric', 'pin', 'password',
    'profile', 'settings', 'account', 'analytics', 'ticket', 'support',
    'notification', 'dark mode', 'theme', 'top up', 'deposit', 'fund',
    'kharcha', 'paise', 'bhautan', 'khata', 'smarty',
    // Nepali
    'पैसा', 'खर्च', 'बजेट', 'ब्यालेन्स', 'कारोबार', 'सुरक्षा', 'लगइन',
  ];
  for (const anchor of walletAnchorWords) {
    if (lower.includes(anchor)) return false;
  }

  // Patterns that are clearly off-topic
  const offTopicPatterns = [
    /^(who is|what is|tell me about|explain|define)\s+(the\s+)?(prime minister|president|king|queen|capital|history|war|science|math|physics|chemistry|biology|geography|politics)/i,
    /(cricket|football|soccer|tennis|ipl|fifa|nba|sports|game|movie|film|music|song|recipe|cook|food recipe|weather|news|stock market|crypto(?!currency of smartwallet)|bitcoin|ethereum)/i,
    /(write a poem|write a story|tell a joke|translate|what time is it|how old|what year|capital city|distance between)/i,
    /(esewa|khalti|ime pay|fonepay|connectips|paypal|gpay|google pay|apple pay|samsung pay|stripe|razorpay)/i,
    /(chatgpt|openai|gpt|claude|gemini|llama|mistral|copilot|bard|grok)/i,
  ];
  for (const pattern of offTopicPatterns) {
    if (pattern.test(lower)) return true;
  }

  return false;
};

/**
 * Match a user query against SmartWallet's internal knowledge base
 */
export const findLocalKnowledgeMatch = (query) => {
  const cleanQuery = query.toLowerCase().trim();

  for (const item of SMARTWALLET_KNOWLEDGE_BASE) {
    for (const kw of item.keywords) {
      if (cleanQuery.includes(kw)) {
        return item;
      }
    }
  }
  return null;
};

/**
 * Determine in-app action shortcut from query or AI response text
 */
export const detectActionFromText = (text) => {
  const lower = text.toLowerCase();
  if (
    lower.includes('open send money') ||
    lower.includes('send money') ||
    lower.includes('transfer') ||
    lower.includes('पैसा पठाउनुहोस्') ||
    lower.includes('पैसा पठाउने')
  ) {
    return { type: 'SEND_MONEY', label: '🚀 Open Send Money' };
  }
  if (
    lower.includes('open scanner') ||
    lower.includes('scan qr') ||
    lower.includes('qr scanner') ||
    lower.includes('क्युआर स्क्यान') ||
    lower.includes('क्युआर कोड')
  ) {
    return { type: 'SCAN_QR', label: '📷 Open QR Scanner' };
  }
  if (lower.includes('show my qr') || lower.includes('receive qr') || lower.includes('receive money') || lower.includes('क्युआर देखाउनुहोस्')) {
    return { type: 'RECEIVE_QR', label: '📱 Show My QR Code' };
  }
  if (lower.includes('log expense') || lower.includes('add expense') || lower.includes('record expense') || lower.includes('खर्च थप्नुहोस्')) {
    return { type: 'ADD_EXPENSE', label: '➕ Log an Expense' };
  }
  if (lower.includes('add money') || lower.includes('top up') || lower.includes('deposit') || lower.includes('पैसा थप्नुहोस्')) {
    return { type: 'ADD_MONEY', label: '💳 Add Money to Wallet' };
  }
  if (lower.includes('view analytics') || lower.includes('budget') || lower.includes('spending trend') || lower.includes('बजेट तथा विश्लेषण')) {
    return { type: 'VIEW_ANALYTICS', label: '📊 View Analytics & Budget' };
  }
  if (lower.includes('view all transactions') || lower.includes('transaction history') || lower.includes('statement') || lower.includes('सबै कारोबार')) {
    return { type: 'VIEW_TRANSACTIONS', label: '📜 View All Transactions' };
  }
  if (lower.includes('support ticket') || lower.includes('open ticket') || lower.includes('contact human') || lower.includes('सपोर्ट टिकट')) {
    return { type: 'SUBMIT_TICKET', label: '🎫 Submit Support Ticket' };
  }
  return null;
};

/**
 * Get the saved Grok API key or fallback to environment/default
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
 * Send user query to Grok AI (xAI) with fallback to SmartWallet local Knowledge Base
 * 
 * @param {string} userMessage - User's current message
 * @param {Array} conversationHistory - Prior conversation [{ role: 'user'|'assistant', content: string }]
 * @param {Object} userContext - Context (name, balance, etc.)
 * @returns {Promise<{ reply: string, action: Object|null, source: 'grok'|'local' }>}
 */
export const askSmartyAI = async (userMessage, conversationHistory = [], userContext = {}) => {
  const apiKey = await getGrokApiKey();

  // 1. If no Grok API key is configured, respond immediately with the SmartWallet Knowledge Base
  if (!apiKey) {
    const localMatch = findLocalKnowledgeMatch(userMessage);
    if (localMatch) {
      return {
        reply: localMatch.reply,
        action: localMatch.action,
        source: 'local'
      };
    }

    // Default polite bilingual greeting
    const isNepaliQuery = /[\u0900-\u097F]/.test(userMessage) ||
      userMessage.toLowerCase().includes('nepali') ||
      userMessage.toLowerCase().includes('kura');

    if (isNepaliQuery) {
      return {
        reply: `नमस्ते ${userContext.userName || ''}! म **Smarty**, तपाईंको स्मार्टवालेट ग्राहक सहायता सहायक हुँ। 😊

म तपाईंलाई पैसा पठाउन, क्युआर स्क्यान गर्न, दैनिक खर्च रेकर्ड गर्न वा कुनै पनि कारोबार समस्यामा सहयोग गर्न सक्छु।

कृपया माथि दिइएका विषयहरू ट्याप गर्नुहोस् वा आफ्नो जिज्ञासा लेख्नुहोस्!`,
        action: null,
        source: 'local'
      };
    }

    return {
      reply: `Hi ${userContext.userName || 'there'}! I'm **Smarty**, your SmartWallet Customer Care & AI Guide.

I can guide you in **English** and **नेपाली (Nepali)** on:
• **Sending Money:** Fast 4-step transfer to any recipient.
• **QR Payments:** Scan merchant QRs or display your personal receive QR.
• **Expense Tracker:** Log daily expenses and monitor budget limits.
• **Biometrics:** Set up Face ID or Fingerprint for seamless login.
• **Customer Care:** Troubleshoot transactions or raise an issue ticket.

How can I help you today? You can also ask me in Nepali (*"नेपालीमा कुरा गर्न मिल्छ?"*) or tap a suggestion above!`,
      action: null,
      source: 'local'
    };
  }

  // 2. Call xAI Grok API
  try {
    const messages = [
      {
        role: 'system',
        content: `${SMARTY_SYSTEM_PROMPT}

CURRENT LOGGED IN USER CONTEXT:
- Name: ${userContext.userName || 'Valued User'}
- User ID: ${userContext.userId || 'Unknown'}
- Wallet Balance: Rs. ${userContext.balance !== undefined ? userContext.balance : 'Available'}
- Registered Phone: ${userContext.phone || 'Available'}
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

    if (!response.ok) {
      const errorData = await response.text();
      console.warn(`Grok API error [${response.status}]:`, errorData);
      throw new Error(`Grok API responded with status ${response.status}`);
    }

    const data = await response.json();
    const replyText = data.choices?.[0]?.message?.content || "I'm having a little trouble thinking right now. Please try again or tap a quick topic above!";

    // Automatically detect actionable items from Grok's reply or user query
    const detectedAction = detectActionFromText(replyText) || detectActionFromText(userMessage);

    return {
      reply: replyText,
      action: detectedAction,
      source: 'grok'
    };
  } catch (error) {
    console.warn('Grok API network or key failure, falling back to SmartWallet Knowledge Base:', error);

    // Graceful fallback to SmartWallet local knowledge base
    const localMatch = findLocalKnowledgeMatch(userMessage);
    if (localMatch) {
      return {
        reply: localMatch.reply,
        action: localMatch.action,
        source: 'local'
      };
    }

    return {
      reply: `नमस्ते! I'm currently running in offline guide mode. 

You can chat with me in **English** or **नेपाली (Nepali)**:
• **Send Money** (पैसा पठाउने)
• **Scan / Show QR Code** (क्युआर स्क्यान)
• **Log Expenses** (खर्च रेकर्ड)
• **View Analytics & Budget** (मासिक बजेट)

What would you like assistance with?`,
      action: detectActionFromText(userMessage),
      source: 'local'
    };
  }
};
