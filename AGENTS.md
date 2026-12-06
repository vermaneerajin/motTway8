# AGENTS.md — moTway8 Architecture, Requirements & Agent Guide

This document provides complete context on the **moTway8** project—its product requirements, architecture, data model, use cases, build configuration, and verification rules—for any AI coding agent working in this repository.

---

## 1. Product Overview

- **App Name**: moTway8 (`moTway8 - Mindful Motivation`)
- **Package / Bundle Identifier**: `com.motway.app`
- **Target Platform**: Android (built with **Tauri v2 + Rust**), with a responsive browser preview mode.
- **Purpose**: A simple, calming, distraction-free mobile app where users tap their current mood from floating bubbles on the first screen and immediately receive a random, uplifting motivational quote tailored to that mood.

---

## 2. Hard Requirements & Design Constraints

Any modification **must** preserve these core requirements:

1. **Top 10 Static Worldwide Moods in Bubbles**:
   - Screen 1 must display the 10 hardcoded moods as interactive floating bubbles.
   - Moods (`id` → `name`):
     1. `stressed` → Stressed & Overwhelmed (`🌿`)
     2. `anxious` → Anxious & Uneasy (`🕊️`)
     3. `sad` → Sad & Heavy-Hearted (`🌧️`)
     4. `exhausted` → Tired & Burnt Out (`☕`)
     5. `unmotivated` → Unmotivated & Stuck (`⚡`)
     6. `grateful` → Grateful & Content (`✨`)
     7. `joyful` → Joyful & Energetic (`☀️`)
     8. `frustrated` → Frustrated & Irritated (`🌊`)
     9. `lonely` → Lonely & Disconnected (`💛`)
     10. `hopeful` → Hopeful & Ambitious (`🌱`)
2. **Hardcoded Static Quotes (≥ 200 per Mood)**:
   - Every mood must have **at least 200 unique hardcoded motivational quotes** (currently **205 per mood**, **2,050 total**).
   - No external API calls or dynamic fetching.
   - Quotes are shown randomly.
3. **Stateless Mood Selection (No Persistence)**:
   - **Do NOT store** the user's mood selection in `localStorage`, `sessionStorage`, cookies, SQLite, preferences, or files.
   - The app must always start fresh on Screen 1 (Mood Bubbles) and clear in-memory mood state when returning to Screen 1.
4. **Light Theme Only (No Dark Theme)**:
   - Primary calming accent color: **`#369369`**.
   - Background: `#F8FAF9`, cards/surfaces: `#FFFFFF`, text: `#1E293B` / `#526071`.
   - `color-scheme: light` must be enforced, including `@media (prefers-color-scheme: dark)` overrides so OS dark mode never alters the light UI.
5. **Calm App Icon (`#369369`)**:
   - Minimalist lotus + ambient bubble icon rendered in `#369369` across `src/assets/icon.png`, `src-tauri/icons/`, and `src-tauri/gen/android/app/src/main/res/mipmap-*` (plus `drawable/ic_launcher_background.xml`).
6. **Keep It Simple**:
   - Two-screen primary flow (Mood Bubbles → Quote Reveal) plus accessible native `<dialog>` sheets (`#reminder-dialog`, `#favorites-dialog`, `#breathing-dialog`). Do not add accounts, mood history logs, or analytics unless explicitly requested.

---

## 3. Architecture & File Map

```text
moTway8/
├── AGENTS.md                       # This guide for AI agents
├── README.md                       # Setup, CLI, wireless ADB, and Play Store guide
├── package.json                    # Scripts: dev (Vite), build, preview, tauri
├── scripts/
│   ├── generate_quotes.py          # Generates 205 quotes/mood -> src/quotes.json & src-tauri/src/quotes.rs
│   ├── generate_icons.py           # Generates #369369 PNG icons for Tauri, Web, and Android mipmaps
│   └── verify_app.py               # Automated checks for quotes, icons, light theme, statelessness & features
├── src/                            # Frontend (Vanilla HTML/CSS/JS ES modules, served via frontendDist "../src")
│   ├── index.html                  # Two-screen SPA + Reminder, Saved Favorites & 60s Breathing <dialog> modals
│   ├── styles.css                  # Light-only design system, bubbles, toolbar, dialogs & breathing orb CSS
│   ├── main.js                     # Stateless mood UI + Favorites, TTS, Soundscapes, Breathing & Reminders
│   ├── share-card.js               # 1080x1350 2D <canvas> quote card renderer + Android/Web Share helper
│   ├── soundscapes.js              # Offline Web Audio procedural Rain, Breeze, and Singing Bowl synthesizer
│   ├── breathing.js                # 60-second (4s Inhale / 4s Hold / 4s Exhale) guided breathing controller
│   ├── quotes.json                 # 2,050 hardcoded quotes grouped by mood ID
│   └── assets/icon.png             # App icon displayed in header & favicon
└── src-tauri/                      # Rust + Tauri v2 backend
    ├── Cargo.toml                  # Dependencies: tauri v2, serde, serde_json (no tauri-plugin-opener)
    ├── tauri.conf.json             # App config (productName: moTway8, identifier: com.motway.app)
    ├── capabilities/default.json   # Permissions: ["core:default"]
    ├── src/
    │   ├── main.rs                 # Desktop entry point
    │   ├── lib.rs                  # Mobile entry point + Tauri commands
    │   ├── quotes.rs               # Static Rust arrays (QUOTES_*) + unit tests
    │   ├── reminders.rs            # ReminderSlot model, 4 daily presets, validation + unit tests
    │   └── favorites.rs            # FavoriteQuote model (quote + author only, no mood tracking) + unit tests
    └── gen/android/                # Native Android Gradle project
        ├── build.gradle.kts        # AGP 8.11.1, Kotlin 2.1.0
        ├── buildSrc/build.gradle.kts # RustPlugin AGP 8.11.1
        ├── gradle.properties       # android.useAndroidX=true, android.builtInKotlin=false, android.newDsl=false
        ├── gradle/wrapper/gradle-wrapper.properties # Gradle 8.14-all
        └── app/
            ├── build.gradle.kts    # compileSdk = 36, targetSdk = 36, minSdk = 24
            ├── proguard-rules.pro  # Keeps ReminderBridge, MoTwayNativeBridge, ReminderReceiver & Widget
            └── src/main/
                ├── AndroidManifest.xml       # Launcher, POST_NOTIFICATIONS, BOOT_COMPLETED, Receiver & Widget
                ├── java/com/motway/app/
                │   ├── MainActivity.kt              # Attaches MoTwayReminders & MoTwayNative JS bridges
                │   ├── ReminderManager.kt           # AlarmManager scheduler, ReminderReceiver, ReminderBridge
                │   ├── MoTwayNativeBridge.kt        # Image Share, Favorites, TTS, Haptics & Soundscape bridge
                │   ├── AmbientSoundService.kt       # Foreground mediaPlayback PCM synth service (background audio)
                │   └── DailySparkWidgetProvider.kt  # Home screen AppWidgetProvider with Spark refresh
                └── res/
                    ├── drawable/widget_bg.xml & widget_pill_bg.xml
                    ├── layout/widget_daily_spark.xml
                    ├── xml/daily_spark_widget_info.xml
                    └── values/strings.xml    # app_name, main_activity_title & widget_description
```

---

## 4. Component Details & Data Flow

### Rust Backend (`src-tauri/src/`)
- **`lib.rs`**:
  - Registers `#[tauri::command]` handlers:
    - `get_moods() -> Vec<MoodInfo>`
    - `get_random_quote(mood_id: String) -> Option<QuoteItem>`
    - `get_total_quotes_count() -> usize`
  - Uses `#[cfg_attr(mobile, tauri::mobile_entry_point)]` on `pub fn run()`.
- **`quotes.rs`**:
  - Defines `MoodInfo` and `QuoteItem` (`Serialize`, `Deserialize`).
  - Stores 10 static arrays `QUOTES_STRESSED`, `QUOTES_ANXIOUS`, `QUOTES_SAD`, `QUOTES_EXHAUSTED`, `QUOTES_UNMOTIVATED`, `QUOTES_GRATEFUL`, `QUOTES_JOYFUL`, `QUOTES_FRUSTRATED`, `QUOTES_LONELY`, `QUOTES_HOPEFUL` (205 `(&str, &str)` tuples each).
  - `get_random_quote_for_mood(mood_id: &str)` uses `SystemTime::now()` subsecond nanoseconds modulo `list.len()` to select a random quote.
  - Includes `#[cfg(test)] mod tests` verifying 10 moods, `>= 200` quotes per mood, `>= 2000` total quotes, and `None` for invalid mood IDs.
- **Note on Desktop Dependencies**: `tauri-plugin-opener` and `"opener:default"` were intentionally omitted from `Cargo.toml`, `lib.rs`, and `capabilities/default.json` so Android cross-compilation and headless environments do not require Linux desktop `libdbus-1-dev` / `pkg-config`.

### Frontend (`src/`)
- **`main.js`**:
  - Holds only in-memory state: `MOODS_DATA`, `currentMoodId`, `lastQuoteIndex`.
  - `getTauriInvoke()` resolves `window.__TAURI__.core.invoke` (Tauri v2) or `window.__TAURI__.invoke`.
  - `renderMoodBubbles()` calls `invoke('get_moods')` and falls back to `src/quotes.json` if running in a standard browser.
  - `displayRandomQuote(moodId, animate)` calls `invoke('get_random_quote', { moodId })` and falls back to `MOODS_DATA[moodId].quotes` with consecutive-repeat avoidance (`lastQuoteIndex`).
  - `showMoodsScreen()` resets `currentMoodId = null` and `lastQuoteIndex = -1`.

---

## 5. Primary Use Cases & User Flows

1. **UC-1: View Mood Bubbles (Initial Launch)**
   - User opens moTway8 → `#screen-moods` is active.
   - Displays calm `#369369` header, wisdom count pill (`2,050+ Timeless Reflections`), and 10 floating mood bubbles in a 2-column responsive grid.
2. **UC-2: Select a Mood & Receive Motivation**
   - User taps any mood bubble → `onSelectMood(moodId)` updates the mood badge and transitions to `#screen-quote`.
   - A random quote from that mood's 205 quotes is displayed with author attribution and a breathing aura animation.
3. **UC-3: Get Another Motivational Quote ("Another Spark")**
   - User taps `#btn-new-quote` → `displayRandomQuote(currentMoodId, true)` animates the quote card (`flip-anim`) and renders a new random quote for the same mood.
4. **UC-4: Copy Quote**
   - User taps `#btn-copy-quote` → copies `"<quote>"\n— <author>` to the clipboard and shows `#toast` (`Quote copied to clipboard 🕊️`).
5. **UC-5: Return / Change Mood**
   - User taps `#btn-back` or `#btn-change-mood` → `showMoodsScreen()` clears `currentMoodId` and returns to `#screen-moods`. No mood is persisted.
6. **UC-6: Configure Multiple Daily Mood Reminders**
   - User taps `#btn-open-reminders` on Screen 1 → opens `<dialog id="reminder-dialog" closedby="any">`.
   - User toggles any combination of **Morning** (`08:30`), **Afternoon** (`13:30`), **Evening** (`18:30`), **Before Night** (`21:30`), or adds custom daily times (`#btn-add-reminder`, up to 8 total), and taps `#btn-save-reminders`.
   - On Android, `ReminderBridge` requests `POST_NOTIFICATIONS` permission if needed, persists reminder slots in `SharedPreferences` (never storing mood selection), and schedules daily wakeup alarms via `AlarmManager` + `ReminderReceiver` (rescheduled automatically on `BOOT_COMPLETED`). Tapping a notification opens `MainActivity` on Screen 1 so the user can select their mood.
7. **UC-7: Share Quote as a Styled Card Image**
   - User taps `#btn-share-quote` → `shareQuoteCard()` renders a `1080×1350` `#369369` light-theme PNG on `<canvas>` and shares via `MoTwayNative.shareQuoteImage()` (`FileProvider` + Android Share Sheet) or Web Share / PNG download.
8. **UC-8: Save & Revisit Favorite Quotes**
   - User taps `#btn-favorite-quote` (`♡` / `♥`) on a quote card → bookmarks `{ quote, author }` offline (without storing mood history) via `MoTwayNative` / Tauri `save_favorites`.
   - User taps `#btn-open-favorites` on Screen 1 → opens `<dialog id="favorites-dialog" closedby="any">` to listen, share, copy, or remove saved quotes.
9. **UC-9: 1-Minute Guided Breathing, Background Soundscapes Mini-Player & Listen Aloud**
   - User taps `#btn-open-breathing` → opens `<dialog id="breathing-dialog" closedby="any">` running five `4s Inhale • 4s Hold • 4s Exhale` cycles (`60s`) with gentle haptic ticks.
   - User taps `#btn-soundscape` or `#btn-header-sound` → starts background ambient sound (`Soft Rain`, `Forest Breeze`, `Singing Bowl`) via Android's `AmbientSoundService` (`mediaPlayback` foreground service so audio continues when backgrounded or screen-locked) and reveals the persistent bottom `#sound-mini-player` with **Switch**, **Pause/Resume**, and **Stop** controls.
   - User taps `#btn-listen-quote` for calm `0.88x` offline `TextToSpeech`.
10. **UC-10: Android Home Screen "Daily Spark" Widget**
   - User adds **moTway8 Daily Spark** widget to Android home screen → displays a calm `#369369` quote card; tapping `↻ Spark` refreshes the quote in place, and tapping the card launches `MainActivity` on Screen 1.

---

## 6. Agent Development & Verification Workflow

- **Updating Quotes**:
  - Edit `scripts/generate_quotes.py` and run `python3 scripts/generate_quotes.py`.
  - **Important**: Running `generate_quotes.py` overwrites `src-tauri/src/quotes.rs`; re-add the `#[cfg(test)] mod tests` block if needed, or preserve it in the generator.
- **Updating Icons**:
  - Edit `scripts/generate_icons.py` and run `python3 scripts/generate_icons.py` (requires `Pillow`).
- **Verification Checklist (run after edits)**:
  1. `python3 scripts/verify_app.py` — validates 10 moods, ≥200 quotes/mood, icons, light theme, and no `localStorage`/`sessionStorage`.
  2. `cargo check --target aarch64-linux-android --tests` (inside `src-tauri/`) — validates Rust & unit tests compile cleanly for Android.
  3. `npm run tauri android build -- --debug --target aarch64 --apk` — builds the Android APK (requires `ANDROID_HOME` and `NDK_HOME` set).
