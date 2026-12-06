# moTway8 — Mindful Motivation Android App

A tranquil Android mobile application created with **Tauri v2 & Rust** designed to enhance your thoughts and uplift your spirit through mindful wisdom.

---

## ✨ Features

- **Top 10 Global Moods in Floating Bubbles**:
  - 🌿 **Stressed & Overwhelmed**
  - 🕊️ **Anxious & Uneasy**
  - 🌧️ **Sad & Heavy-Hearted**
  - ☕ **Tired & Burnt Out**
  - ⚡ **Unmotivated & Stuck**
  - ✨ **Grateful & Content**
  - ☀️ **Joyful & Energetic**
  - 🌊 **Frustrated & Irritated**
  - 💛 **Lonely & Disconnected**
  - 🌱 **Hopeful & Ambitious**
- **2,050 Hardcoded Static Motivational Quotes**:
  - Exactly **205 unique quotes per mood** (exceeding the 200-quote minimum).
  - Hardcoded directly in both the Rust backend (`src-tauri/src/quotes.rs`) and the bundled static frontend (`src/quotes.json`).
  - Displayed randomly with consecutive duplicate prevention.
- **Stateless Mood Selection**:
  - Mood choices are never persisted (`localStorage`, `sessionStorage`, cookies, or databases).
  - The app always opens fresh on the Mood Bubble screen.
- **Multi-Slot Daily Mood Reminders**:
  - Built-in daily presets (**Morning** `08:30`, **Afternoon** `13:30`, **Evening** `18:30`, **Before Night** `21:30`) plus support for custom daily reminder times (up to 8 per day).
  - Native Android `AlarmManager` + `BroadcastReceiver` (`ReminderManager.kt`) delivers gentle notifications even when the app is closed and automatically reschedules across device reboots (`BOOT_COMPLETED`). Tapping a notification opens Screen 1 so you can select your current mood.
- **Share Quote as a Styled Card Image**:
  - Renders a crisp `1080×1350` `#369369` light-theme quote card on HTML5 `<canvas>` (`src/share-card.js`) and opens Android's native **Share Sheet** via `FileProvider` (`MoTwayNativeBridge.kt`) or Web Share / PNG download.
- **Saved Reflections (Favorites Sanctuary)**:
  - Bookmark favorite quotes (`♡` / `♥`) offline (`MoTwayNativeBridge.kt` / `src-tauri/src/favorites.rs`) without tracking any mood selection history, and revisit, listen, share, or copy them anytime from Screen 1's **Saved** sheet.
- **1-Minute Guided Breathing (`4s-4s-4s`)**:
  - Calming 60-second visual breathing orb (`src/breathing.js`) with `4s Inhale • 4s Hold • 4s Exhale` pacing and subtle Android haptic ticks.
- **Android Home Screen "Daily Spark" Widget**:
  - Native `#369369` light-theme home screen widget (`DailySparkWidgetProvider.kt`) with an in-place **↻ Spark** refresh button and one-tap launch into Screen 1's mood bubbles.
- **Offline Background Nature Soundscapes & Persistent Mini-Player**:
  - **Soft Rain**, **Forest Breeze**, and **Singing Bowl** run in a native Android `mediaPlayback` Foreground Service (`AmbientSoundService.kt`) so calming audio continues seamlessly even when the app is minimized or the screen is locked (with Web Audio synthesis in browser preview).
  - Whenever sound is active or paused, a persistent bottom **Soundscape Mini-Player** (`#sound-mini-player`) appears across both screens—plus notification shade controls—to **Switch**, **Pause/Resume**, or **Stop** playback with one tap.
- **Offline Listen Aloud (Text-to-Speech)**:
  - Powered by Android's native `TextToSpeech` engine (`0.88x` calm rate) with Web Speech fallback.
- **Calm Light Theme Only**:
  - Built with the soothing primary color **`#369369`** (peaceful jade/sage green).
  - Strict light theme with soft backgrounds and high-contrast, comfortable typography. No dark theme.
- **Custom Calm Icon in `#369369`**:
  - Minimalist zen lotus and radiant mindfulness bubbles icon.
  - Exported for all Android mipmap densities (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`, round, and adaptive foreground/background).

---

## 📱 Android APK Output

After building locally (see **Running & Building Locally** below), the debug APK is generated at:
- `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`

---

## 🛠️ Local Setup (Linux & macOS)

### 1. Install Prerequisites

#### **Linux (Ubuntu / Debian)**
```bash
# System tools, Java 21, and Android Platform Tools (adb)
sudo apt update
sudo apt install -y curl git build-essential openjdk-21-jdk android-sdk-platform-tools

# Install Node.js (v24+ recommended, e.g., via nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install 24

# Install Rust & Cargo
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

#### **macOS (Homebrew)**
```bash
# Install Homebrew if not installed, then install Node, Java, and Android Platform Tools (adb)
brew install node@24 openjdk@21
brew install --cask android-platform-tools

# Install Rust & Cargo
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

> **Android SDK & NDK**: Install Android Studio (or Android Command-Line Tools) and use SDK Manager to install:
> - **Android SDK Platform 36** (`android-36`)
> - **Android SDK Build-Tools**
> - **NDK (Side by side)** (e.g., `28.2.13676358`)
> - **Android SDK Platform-Tools** (`adb`)

### 2. Add Rust Android Compilation Targets
Run on both Linux and macOS:
```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

### 3. Configure Environment Variables

#### **Linux** (add to `~/.bashrc` or `~/.zshrc`)
```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

#### **macOS** (add to `~/.zshrc`)
```bash
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

Reload your shell configuration (`source ~/.bashrc` or `source ~/.zshrc`), and adjust the NDK version folder if yours differs (`ls "$ANDROID_HOME/ndk"`).

### 4. Install Project Dependencies & Verify
```bash
npm install
python3 scripts/verify_app.py
```

---

## 🚀 Running & Building Locally

### Web Browser Preview (Instant UI Check)
```bash
npm run dev
```
Open `http://localhost:3000` in your browser and use DevTools mobile device emulation (<kbd>F12</kbd> → Device Toolbar) to preview the mobile layout.

### Build Android Debug APK
```bash
npm run tauri android build -- --debug --target aarch64 --apk
```
The generated APK will be at `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`.

---

## 📲 Installing & Running on an Android Device (Command Line)

### Option A: USB Debugging (Linux & macOS)

1. **Enable Developer Options on your Android phone**:
   - Go to **Settings → About phone** and tap **Build number** 7 times.
   - Go to **Settings → System → Developer options** and enable **USB debugging**.
2. **Connect your phone via USB** and tap **Allow** on the *"Allow USB debugging?"* RSA prompt on your phone.
3. **Verify connection**:
   ```bash
   adb devices
   ```
   You should see your device ID followed by `device` (not `unauthorized`).
   *(Linux note: If it shows `no permissions`, add udev rules or run `sudo usermod -aG plugdev $USER` and reconnect the cable.)*
4. **Install the APK**:
   ```bash
   adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
   ```
5. **Launch the app from the command line**:
   ```bash
   adb shell am start -n com.motway.app/.MainActivity
   ```
   Or run with live dev hot-reload directly on the device:
   ```bash
   npm run tauri android dev
   ```

---

### Option B: Wireless Debugging — Android 11+ (No USB Cable)

Works identically on **Linux** and **macOS** as long as your computer and Android device are on the **same Wi-Fi network**.

1. **Enable Wireless Debugging on Android**:
   - Go to **Settings → Developer options → Wireless debugging** and turn it **On**.
   - Tap **Wireless debugging** to open its details screen.
2. **Pair your computer (first time only)**:
   - On the phone, tap **Pair device with pairing code**.
   - Note the **IP address & Port** (e.g., `192.168.1.42:37123`) and the **6-digit Wi-Fi pairing code**.
   - On your Linux/macOS terminal, run:
     ```bash
     adb pair 192.168.1.42:37123
     ```
   - Enter the 6-digit pairing code when prompted.
3. **Connect to the device**:
   - Look at the main **Wireless debugging** screen on your phone for the **IP address & Port** under the device name (note: this port is different from the pairing port, e.g., `192.168.1.42:41567`).
   - Run:
     ```bash
     adb connect 192.168.1.42:41567
     ```
4. **Verify wireless connection**:
   ```bash
   adb devices
   ```
   You should see `192.168.1.42:41567    device`.
5. **Install and launch the app wirelessly**:
   ```bash
   adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
   adb shell am start -n com.motway.app/.MainActivity
   ```
   Or run live development wirelessly:
   ```bash
   npm run tauri android dev
   ```

---

### Option C: Wireless Debugging via USB-to-TCP (Android 10 and Earlier)

If your device does not have the Android 11+ Wireless Debugging menu:
1. Connect the phone once via USB and verify `adb devices`.
2. Switch ADB on the phone to TCP/IP mode:
   ```bash
   adb tcpip 5555
   ```
3. Unplug the USB cable.
4. Find your phone's Wi-Fi IP address (**Settings → About phone → IP address** or **Wi-Fi details**).
5. Connect wirelessly and install:
   ```bash
   adb connect <DEVICE_IP>:5555
   adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
   adb shell am start -n com.motway.app/.MainActivity
   ```

---

## 🏪 Publishing moTway8 to the Google Play Store (First-Time Guide)

If this is your first time publishing an Android app, follow these step-by-step instructions from account creation to going live on Google Play.

> **Important**: Google Play **does not** accept debug APKs (`motway8-debug.apk`). You must build and sign a **Release Android App Bundle (`.aab`)**.

---

### Step 1: Create a Google Play Developer Account

1. Go to [Google Play Console Sign-Up](https://play.google.com/console/signup) and sign in with your Google account.
2. Choose your account type:
   - **Personal**: For individual developers.
   - **Organization**: For registered businesses (requires a D-U-N-S number).
3. Pay the one-time **$25 USD** registration fee.
4. Complete **Identity Verification** (upload a valid government-issued ID and verify your address, email, and phone number). Verification can take a few days.

> **Note for New Personal Accounts**: Google requires new personal developer accounts to run a **Closed Test with at least 12 testers opted in for 14 continuous days** before applying for Production access (covered in Step 7).

---

### Step 2: Generate a Release Keystore (Signing Key)

Every app on Google Play must be digitally signed with a private keystore. **Never lose this file or its passwords**, and **never commit it to Git**.

Run this command on **Linux** or **macOS** (requires Java JDK 21 installed from Local Setup):
```bash
keytool -genkey -v -keystore "$HOME/motway8-release-key.jks" -keyalg RSA -keysize 2048 -validity 10000 -alias motway8
```
- Enter a strong keystore password and key password when prompted.
- Fill in your name/organization details when asked.
- Back up `~/motway8-release-key.jks` and your passwords in a secure password manager or offline backup.

---

### Step 3: Build a Signed Release App Bundle (`.aab`)

#### Option A: Sign via Gradle (`keystore.properties`) + Tauri CLI
1. Create `src-tauri/gen/android/keystore.properties` (do **not** commit this file):
   ```properties
   password=YOUR_KEYSTORE_PASSWORD
   keyAlias=motway8
   storeFile=/home/YOUR_USERNAME/motway8-release-key.jks
   ```
   *(On macOS, use `/Users/YOUR_USERNAME/motway8-release-key.jks`.)*
2. Update `src-tauri/gen/android/app/build.gradle.kts` to load `keystore.properties` in `signingConfigs { create("release") { ... } }` and assign `signingConfig = signingConfigs.getByName("release")` inside `buildTypes { getByName("release") { ... } }`.
3. Build the release `.aab` across all Android ABIs:
   ```bash
   npm run tauri android build -- --aab
   ```
   The output bundle will be generated at:
   `src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`

#### Option B: Sign via Android Studio (Easiest for First-Time)
1. Build the release project or open `src-tauri/gen/android` in **Android Studio**.
2. In the top menu, click **Build → Generate Signed Bundle / APK…**.
3. Select **Android App Bundle**, click **Next**.
4. Choose your `motway8-release-key.jks` file, enter your passwords and alias (`motway8`), and click **Next**.
5. Select **universalRelease** (or **release**), then click **Create**.
6. Android Studio will output the signed `.aab` file and show a **"locate"** link in the bottom-right notification.

*(Note: For future updates, increment `version` in `src-tauri/tauri.conf.json` and `versionCode` so Google Play accepts the new `.aab`.)*

---

### Step 4: Prepare Store Listing Assets & Privacy Policy

Before filling out Play Console, prepare these required items:

1. **App Icon (`512 × 512 px` PNG)**:
   - Already generated for you at [`src/assets/icon.png`](src/assets/icon.png) (`512×512`, `#369369`).
2. **Feature Graphic (`1024 × 500 px` PNG or JPEG)**:
   - A calm banner image featuring the `moTway8` name, `#369369` color, and tagline (e.g., *"Mindful Motivation for Every Mood"*).
3. **Phone Screenshots (minimum 2 images)**:
   - Capture screenshots of Screen 1 (the 10 Mood Bubbles) and Screen 2 (the Motivation Quote Reveal) from your Android device or emulator (`16:9` or `9:16` aspect ratio, `320 px` to `3840 px`).
4. **App Listing Text**:
   - **App name** (max 30 chars): `moTway8`
   - **Short description** (max 80 chars): `Tap your mood bubble for instant, calming motivation. 2,000+ offline quotes.`
   - **Full description** (max 4,000 chars): Describe the 10 moods, 205+ offline quotes per mood, zero tracking/stateless design, and calm `#369369` light theme.
5. **Privacy Policy URL (Required)**:
   - Google Play requires a live public URL even though **moTway8** collects **zero data**, has **no accounts**, **no ads**, and **does not store mood selections**.
   - Create a simple webpage (e.g., via GitHub Pages, Google Sites, or your website) stating that moTway8 runs 100% offline and does not collect, store, or share any personal data.

---

### Step 5: Create Your App in Google Play Console

1. Sign in to [Google Play Console](https://play.google.com/console).
2. Click **All apps → Create app**.
3. Fill in the details:
   - **App name**: `moTway8`
   - **Default language**: `English (United States)` (or your preference)
   - **App or game**: `App`
   - **Free or paid**: `Free`
4. Check the **Developer Program Policies** and **US export laws** declarations, then click **Create app**.

---

### Step 6: Complete the "Set up your app" Checklist (App Content)

In your app's **Dashboard**, scroll down to **Set up your app** and complete every item:

1. **Privacy policy**: Enter your public Privacy Policy URL.
2. **App access**: Select **"All functionality in my app is available without any access restrictions"** (since moTway8 has no login).
3. **Ads**: Select **"No, my app does not contain ads"**.
4. **Content rating**: Start the IARC questionnaire → choose **Utility, Productivity, Communication, or Other** → answer **No** to violence, user-generated content, location sharing, and purchases → **Save & Submit**.
5. **Target audience**: Select `13–15`, `16–17`, and `18 and over` (or include younger ages only if you want to comply with Google Play's Families Policy requirements).
6. **News apps**: Select **No**.
7. **Data safety**:
   - *"Does your app collect or share any of the required user data types?"* → **No**.
   - Submit the form.
8. **Government apps**: Select **No**.
9. **Financial features**: Select **My app doesn't provide any financial features**.
10. **Health**: Select **My app does not have any health features** (moTway8 is a general motivational quote app, not a medical/clinical app).
11. **Advertising ID**: Select **No** (moTway8 does not use the `AD_ID` permission).
12. **Store settings & Main store listing**: Choose category **Lifestyle** (or **Health & Fitness**), add your contact email, upload the `512×512` icon, `1024×500` feature graphic, and phone screenshots, and save.

---

### Step 7: Upload the `.aab`, Complete Testing, and Publish

1. **Opt in to Play App Signing**: When you create your first release, Play Console will ask to enable **Play App Signing** (recommended—click **Continue**).
2. **Closed Testing (Required for new Personal accounts)**:
   - Go to **Testing → Closed testing → Create track**.
   - Upload your signed `.aab` file (`app-universal-release.aab`).
   - Add a release name (e.g., `1.0 (0.1.0)`) and brief release notes → **Next → Save → Send for review**.
   - Under the **Testers** tab, add at least **12 testers** by email (or a Google Group), copy the **Join on Android / Join on the web** opt-in link, and have at least 12 testers opt in and keep the app installed for **14 continuous days**.
   - Once the 14-day test completes, click **Apply for production** from the Dashboard and answer the short review questions.
3. **Production Release** *(Available directly for Organization accounts, or after Closed Testing approval for Personal accounts)*:
   - Go to **Release → Production → Create new release** (or promote your tested release).
   - Select your **Countries / regions** (e.g., *Add all countries/regions*).
   - Click **Next → Save → Send for review**.
4. **Wait for Approval**:
   - Initial app reviews typically take **1–7 days**. Once approved, **moTway8** will be live on the Google Play Store!

---

## 📂 Project Structure

- `src/` - Web frontend:
  - `index.html`: Two-screen layout for Mood Bubbles and Motivation reveal.
  - `styles.css`: Strict light theme styling (`#369369`) with floating animations and safe areas.
  - `main.js`: Stateless UI controller interfacing with Rust Tauri IPC (with `quotes.json` fallback).
  - `quotes.json`: Bundled database of 2,050 quotes across 10 moods.
  - `assets/icon.png`: Calm `#369369` app icon.
- `src-tauri/` - Rust Backend:
  - `src/lib.rs`: Exposes `get_moods`, `get_random_quote`, and `get_total_quotes_count` Tauri commands.
  - `src/quotes.rs`: Static Rust quote data and unit tests.
  - `gen/android/`: Native Android project generated by Tauri.
- `scripts/` - Utilities:
  - `generate_quotes.py`: Generates the 205+ quotes per mood in JSON and Rust.
  - `generate_icons.py`: Generates all Android and Tauri icons in `#369369`.
  - `verify_app.py`: Verification test suite for all project requirements.
- `AGENTS.md` - Complete architecture, requirements, and use-case specification for AI agents.
