# SmartWallet

A cross-platform personal finance and micro-expense tracking mobile application built with React Native and Expo.

---

## How to Run This Project (After Unzipping)

### 1. Prerequisites
- **Node.js** (v18 or newer) — includes `npm`
- **Expo Go** app on Android/iOS (or an Android Emulator / Web browser)

### 2. Extract and Open the Folder
Unzip the submitted archive and open a terminal inside the extracted `SmartWallet` folder:

```bash
cd SmartWallet
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Start the Application
```bash
npx expo start
```

Once the Expo server starts:
- Press **`w`** to open directly in your PC web browser.
- Press **`a`** to launch in an Android Emulator (if Android Studio is installed).
- Scan the terminal QR code with **Expo Go** on Android or the **Camera** app on iOS to run on a physical device.

*(Firebase is already pre-configured in `src/firebase/config.js`, so no extra environment setup is required to run the app.)*

---

## Project Structure

```text
├── assets/          # App icons, images, and splash screens
├── src/
│   ├── components/  # Reusable UI components & Smarty AI chat modal
│   ├── contexts/    # Theme provider (Light/Dark mode)
│   ├── firebase/    # Pre-configured Firebase Auth, Firestore & messaging
│   ├── hooks/       # Localization hook
│   ├── navigation/  # Stack & tab navigation
│   ├── screens/     # Dashboard, Auth, All Transactions, Transaction Details
│   ├── services/    # Smarty AI service
│   └── utils/       # PDF receipts, notifications, translations
├── App.js           # Application entry point
├── app.json         # Expo configuration
└── package.json     # Dependencies and scripts
```
