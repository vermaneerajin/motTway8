// moTway8: Mindful Motivation
// Pair programming with Tauri & Rust

import { shareQuoteCard } from './share-card.js';
import { AmbientSoundEngine } from './soundscapes.js';
import { GuidedBreathingSession } from './breathing.js';

// Hardcoded static fallback dataset (in case Tauri IPC is delayed or running in web preview)
let MOODS_DATA = null;
let currentMoodId = null;
let lastQuoteIndex = -1;
let isSpeakingAloud = false;
let speechPollTimer = null;

// Favorites state (stores ONLY bookmarked quote & author — never tracks mood selection)
let favoriteQuotes = [];

// Ambient offline soundscape engine & 60s guided breathing controller
let soundEngine = null;
let breathingSession = null;

// Default 4 daily reminder slots (Morning, Afternoon, Evening, Before Night)
const DEFAULT_REMINDERS = [
  {
    id: 'morning',
    label: 'Morning',
    emoji: '🌅',
    time: '08:30',
    enabled: false,
    is_preset: true,
    message: 'Good morning! How does your heart feel as your day begins?'
  },
  {
    id: 'afternoon',
    label: 'Afternoon',
    emoji: '☀️',
    time: '13:30',
    enabled: false,
    is_preset: true,
    message: 'Midday pause — take a gentle breath and check in with your mood.'
  },
  {
    id: 'evening',
    label: 'Evening',
    emoji: '🌇',
    time: '18:30',
    enabled: false,
    is_preset: true,
    message: 'Evening unwind — select your mood for a grounding reflection.'
  },
  {
    id: 'night',
    label: 'Before Night',
    emoji: '🌙',
    time: '21:30',
    enabled: false,
    is_preset: true,
    message: 'Before you rest tonight, check in with your mood for peaceful thoughts.'
  }
];

const MAX_DAILY_REMINDERS = 8;
let reminderSlots = structuredClone(DEFAULT_REMINDERS);
let draftReminderSlots = [];
let browserReminderTimer = null;
let lastTriggeredMinuteKey = '';

// Platform bridge helpers
function getTauriInvoke() {
  if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
    return window.__TAURI__.core.invoke;
  }
  if (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function') {
    return window.__TAURI__.invoke;
  }
  return null;
}

function getAndroidReminderBridge() {
  if (window.MoTwayReminders && typeof window.MoTwayReminders.getRemindersJson === 'function') {
    return window.MoTwayReminders;
  }
  return null;
}

function getAndroidNativeBridge() {
  if (window.MoTwayNative) {
    return window.MoTwayNative;
  }
  return null;
}

// 1. Initialize application
async function initApp() {
  try {
    const resp = await fetch('/quotes.json');
    if (resp.ok) {
      MOODS_DATA = await resp.json();
    }
  } catch (err) {
    console.warn('Could not load /quotes.json directly, relying on Tauri backend', err);
  }

  setupUI();
  await renderMoodBubbles();
  await Promise.all([loadReminderSettings(), loadFavoriteQuotes()]);
  soundEngine.syncFromPlatform();
  startWebFallbackTicker();
}

// Helper to wire light-dismiss fallback & returnValue reset on all <dialog closedby="any">
function setupAccessibleDialogs() {
  const dialogs = document.querySelectorAll('dialog[closedby="any"]');
  dialogs.forEach((dialog) => {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) {
          dialog.close();
        }
      });
    }
  });
}

// 2. Setup event listeners and UI controls
function setupUI() {
  setupAccessibleDialogs();

  const btnBack = document.getElementById('btn-back');
  const btnChangeMood = document.getElementById('btn-change-mood');
  const btnNewQuote = document.getElementById('btn-new-quote');
  const btnCopyQuote = document.getElementById('btn-copy-quote');
  const btnShareQuote = document.getElementById('btn-share-quote');

  const btnListenQuote = document.getElementById('btn-listen-quote');
  const btnSoundscape = document.getElementById('btn-soundscape');
  const btnFavoriteQuote = document.getElementById('btn-favorite-quote');

  const btnOpenFavorites = document.getElementById('btn-open-favorites');
  const favoritesDialog = document.getElementById('favorites-dialog');

  const btnOpenBreathing = document.getElementById('btn-open-breathing');
  const breathingDialog = document.getElementById('breathing-dialog');
  const btnBreathingToggle = document.getElementById('btn-breathing-toggle');

  const btnOpenReminders = document.getElementById('btn-open-reminders');
  const reminderDialog = document.getElementById('reminder-dialog');
  const btnAddReminder = document.getElementById('btn-add-reminder');
  const btnSaveReminders = document.getElementById('btn-save-reminders');
  const btnTestReminder = document.getElementById('btn-test-reminder');

  // Navigation
  btnBack.addEventListener('click', showMoodsScreen);
  btnChangeMood.addEventListener('click', showMoodsScreen);

  // Another Spark
  btnNewQuote.addEventListener('click', () => {
    if (currentMoodId) {
      stopQuoteSpeech();
      displayRandomQuote(currentMoodId, true);
    }
  });

  // Copy & Share Image
  btnCopyQuote.addEventListener('click', copyCurrentQuote);
  btnShareQuote.addEventListener('click', () => {
    const quote = document.getElementById('quote-text').textContent.trim();
    const author = document.getElementById('quote-author').textContent.trim();
    const subtitle = document.getElementById('quote-mood-tag').textContent.trim();
    shareQuoteCard({
      quote,
      author,
      subtitle,
      nativeBridge: getAndroidNativeBridge(),
      onToast: showToast
    });
  });

  // Listen Aloud (Offline Text-to-Speech)
  btnListenQuote.addEventListener('click', () => {
    const quote = document.getElementById('quote-text').textContent.trim();
    const author = document.getElementById('quote-author').textContent.trim();
    toggleSpeakQuote(quote, author);
  });

  // Ambient Nature Soundscape & Persistent Bottom Mini-Player
  soundEngine = new AmbientSoundEngine({
    getNativeBridge: getAndroidNativeBridge,
    onChange: syncSoundPlayerUI
  });

  const btnHeaderSound = document.getElementById('btn-header-sound');
  const btnPlayerChange = document.getElementById('btn-player-change');
  const btnPlayerToggle = document.getElementById('btn-player-toggle');
  const btnPlayerStop = document.getElementById('btn-player-stop');
  const playerToolbar = document.getElementById('player-controls-toolbar');

  // Roving tabindex fallback for toolbar focusgroup
  if (playerToolbar && !('focusGroup' in HTMLElement.prototype)) {
    const toolbarItems = Array.from(playerToolbar.querySelectorAll('button'));
    toolbarItems.forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;
    });
    playerToolbar.addEventListener('focusin', ({ target }) => {
      if (toolbarItems.includes(target)) {
        toolbarItems.forEach((b) => {
          b.tabIndex = b === target ? 0 : -1;
        });
      }
    });
    playerToolbar.addEventListener('keydown', (e) => {
      const idx = toolbarItems.indexOf(document.activeElement);
      if (idx === -1) return;
      const rtl = getComputedStyle(playerToolbar).direction === 'rtl';
      const steps = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      if (e.key in steps) {
        e.preventDefault();
        const nextIdx = (idx + steps[e.key] + toolbarItems.length) % toolbarItems.length;
        toolbarItems[nextIdx].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        toolbarItems[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        toolbarItems[toolbarItems.length - 1].focus();
      }
    });
  }

  const handleStartOrCycleSound = () => {
    const state = soundEngine.startOrCycleFromChip();
    if (state.mode !== 'off') {
      showToast(`${state.meta.emoji} ${state.meta.label} playing`);
    }
  };

  btnSoundscape.addEventListener('click', handleStartOrCycleSound);
  if (btnHeaderSound) {
    btnHeaderSound.addEventListener('click', handleStartOrCycleSound);
  }
  if (btnPlayerChange) {
    btnPlayerChange.addEventListener('click', () => {
      const state = soundEngine.cycleNextTrack();
      showToast(`${state.meta.emoji} Switched to ${state.meta.label}`);
    });
  }
  if (btnPlayerToggle) {
    btnPlayerToggle.addEventListener('click', () => {
      soundEngine.togglePauseResume();
    });
  }
  if (btnPlayerStop) {
    btnPlayerStop.addEventListener('click', () => {
      soundEngine.stop();
      showToast('Ambient sound stopped 🌿');
    });
  }

  // Keep bottom mini-player synced if user paused/switched/stopped from Android notification
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && soundEngine) {
      soundEngine.syncFromPlatform();
    }
  });
  window.addEventListener('focus', () => {
    if (soundEngine) {
      soundEngine.syncFromPlatform();
    }
  });

  // Bookmark Favorite
  btnFavoriteQuote.addEventListener('click', () => {
    const quote = document.getElementById('quote-text').textContent.trim();
    const author = document.getElementById('quote-author').textContent.trim();
    toggleCurrentQuoteFavorite(quote, author);
  });

  // Saved Favorites Dialog
  if (btnOpenFavorites && favoritesDialog) {
    btnOpenFavorites.addEventListener('click', () => {
      renderFavoritesDialogList();
      favoritesDialog.showModal();
    });
  }

  // 1-Minute Guided Breathing Dialog
  breathingSession = new GuidedBreathingSession({
    circleEl: document.getElementById('breathing-circle'),
    phaseLabelEl: document.getElementById('breathing-phase-label'),
    subLabelEl: document.getElementById('breathing-sub-label'),
    timerEl: document.getElementById('breathing-timer'),
    toggleBtnEl: btnBreathingToggle,
    getNativeBridge: getAndroidNativeBridge
  });

  if (btnOpenBreathing && breathingDialog) {
    btnOpenBreathing.addEventListener('click', () => {
      breathingDialog.showModal();
      breathingSession.startFresh();
    });
    breathingDialog.addEventListener('close', () => {
      breathingSession.stop();
    });
  }
  if (btnBreathingToggle) {
    btnBreathingToggle.addEventListener('click', () => {
      breathingSession.togglePauseResume();
    });
  }

  // Daily Mood Reminders Dialog
  if (btnOpenReminders && reminderDialog) {
    btnOpenReminders.addEventListener('click', () => {
      draftReminderSlots = structuredClone(reminderSlots);
      renderReminderDialogSlots();
      reminderDialog.showModal();
    });
  }
  if (btnAddReminder) btnAddReminder.addEventListener('click', addCustomReminderSlot);
  if (btnSaveReminders) btnSaveReminders.addEventListener('click', saveReminderSettings);
  if (btnTestReminder) btnTestReminder.addEventListener('click', triggerTestReminder);
}

// 3. Render the top 10 mood bubbles
async function renderMoodBubbles() {
  const container = document.getElementById('bubbles-container');
  if (!container) return;

  container.innerHTML = '';

  const invoke = getTauriInvoke();
  let moodsList = [];

  if (invoke) {
    try {
      moodsList = await invoke('get_moods');
    } catch (e) {
      console.warn('Tauri get_moods invocation error, falling back to local dataset:', e);
    }
  }

  if (!moodsList || moodsList.length === 0) {
    if (MOODS_DATA) {
      moodsList = Object.values(MOODS_DATA).map((item) => ({
        id: item.mood.id,
        name: item.mood.name,
        short_name: item.mood.short_name,
        emoji: item.mood.emoji,
        tagline: item.mood.tagline,
        color: item.mood.color,
        bg_gradient: item.mood.bg_gradient,
        accent: item.mood.accent,
        quote_count: item.count
      }));
    }
  }

  moodsList.forEach((mood, index) => {
    const bubble = document.createElement('button');
    bubble.className = 'mood-bubble';
    bubble.type = 'button';
    bubble.setAttribute('aria-label', `Select mood: ${mood.name}`);

    bubble.style.setProperty('--bubble-tint', mood.bg_gradient || '#EBF5F0');
    bubble.style.setProperty('--bubble-border', `${mood.color}40`);
    bubble.style.setProperty('--bubble-accent', mood.color || '#369369');
    bubble.style.animationDelay = `${(index * 0.2).toFixed(1)}s`;

    bubble.innerHTML = `
      <span class="bubble-badge">${mood.quote_count || 205}</span>
      <div class="bubble-emoji-circle">
        <span>${mood.emoji}</span>
      </div>
      <h2 class="bubble-title">${mood.name}</h2>
      <p class="bubble-tagline">${mood.tagline}</p>
    `;

    bubble.addEventListener('click', () => {
      onSelectMood(mood.id);
    });

    container.appendChild(bubble);
  });
}

// 4. Mood selection handler (Stateless - DO NOT store mood selection)
async function onSelectMood(moodId) {
  // Pure in-memory session only - stateless per requirements (no storage)
  currentMoodId = moodId;
  lastQuoteIndex = -1;
  stopQuoteSpeech();

  let mood = null;
  if (MOODS_DATA && MOODS_DATA[moodId]) {
    mood = MOODS_DATA[moodId].mood;
  }

  const badgeEmoji = document.getElementById('badge-emoji');
  const badgeTitle = document.getElementById('badge-title');
  const moodTag = document.getElementById('quote-mood-tag');

  if (mood) {
    badgeEmoji.textContent = mood.emoji;
    badgeTitle.textContent = mood.short_name || mood.name;
    moodTag.textContent = `Mindful reflection for ${mood.short_name || mood.name}`;
  } else {
    badgeEmoji.textContent = '🕊️';
    badgeTitle.textContent = moodId;
    moodTag.textContent = 'Mindful reflection';
  }

  const screenMoods = document.getElementById('screen-moods');
  const screenQuote = document.getElementById('screen-quote');

  screenMoods.classList.remove('active');
  screenMoods.setAttribute('hidden', '');

  screenQuote.removeAttribute('hidden');
  screenQuote.classList.add('active');

  await displayRandomQuote(moodId, false);
}

// 5. Display random motivational quote for selected mood
async function displayRandomQuote(moodId, animate = false) {
  const quoteCard = document.getElementById('quote-card');
  const quoteText = document.getElementById('quote-text');
  const quoteAuthor = document.getElementById('quote-author');

  if (animate && quoteCard) {
    quoteCard.classList.add('flip-anim');
  }

  let chosenQuote = null;

  const invoke = getTauriInvoke();
  if (invoke) {
    try {
      const result = await invoke('get_random_quote', { moodId });
      if (result && result.quote) {
        chosenQuote = result;
      }
    } catch (e) {
      console.warn('Tauri get_random_quote invoke error, falling back:', e);
    }
  }

  if (!chosenQuote && MOODS_DATA && MOODS_DATA[moodId]) {
    const list = MOODS_DATA[moodId].quotes;
    if (list && list.length > 0) {
      let nextIdx = Math.floor(Math.random() * list.length);
      if (nextIdx === lastQuoteIndex && list.length > 1) {
        nextIdx = (nextIdx + 1) % list.length;
      }
      lastQuoteIndex = nextIdx;
      chosenQuote = list[nextIdx];
    }
  }

  setTimeout(() => {
    if (chosenQuote) {
      quoteText.textContent = chosenQuote.quote;
      quoteAuthor.textContent = chosenQuote.author || 'Timeless Wisdom';
    } else {
      quoteText.textContent =
        'Peace begins the moment you choose not to allow another person or an event to control your emotions.';
      quoteAuthor.textContent = 'Pema Chödrön';
    }

    syncFavoriteButtonState();

    if (animate && quoteCard) {
      quoteCard.classList.remove('flip-anim');
    }
  }, animate ? 200 : 0);
}

// 6. Return to mood bubbles screen
function showMoodsScreen() {
  // Clear selection state - app remains simple and stateless
  currentMoodId = null;
  lastQuoteIndex = -1;
  stopQuoteSpeech();

  const screenMoods = document.getElementById('screen-moods');
  const screenQuote = document.getElementById('screen-quote');

  screenQuote.classList.remove('active');
  screenQuote.setAttribute('hidden', '');

  screenMoods.removeAttribute('hidden');
  screenMoods.classList.add('active');
}

// 7. Copy quote to clipboard & show toast
async function copyTextHelper(quote, author) {
  const textToCopy = `"${quote}"\n— ${author}`;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(textToCopy);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast('Quote copied to clipboard 🕊️');
  } catch (_) {
    showToast('Quote ready in your heart ✨');
  }
}

function copyCurrentQuote() {
  const quoteText = document.getElementById('quote-text').textContent.trim();
  const quoteAuthor = document.getElementById('quote-author').textContent.trim();
  copyTextHelper(quoteText, quoteAuthor);
}

// ==========================================================================
// 8. Offline Listen Aloud (Android Native TextToSpeech + Web Speech Fallback)
// ==========================================================================

function updateListenButtonUI(speaking) {
  isSpeakingAloud = speaking;
  const btn = document.getElementById('btn-listen-quote');
  const label = document.getElementById('listen-btn-label');
  if (btn) btn.classList.toggle('is-active', speaking);
  if (label) label.textContent = speaking ? 'Stop' : 'Listen';
}

function syncSoundPlayerUI(state) {
  const isActive = state.mode !== 'off';
  const miniPlayer = document.getElementById('sound-mini-player');
  const eqBars = document.getElementById('sound-eq-bars');
  const trackTitle = document.getElementById('player-track-title');
  const trackStatus = document.getElementById('player-track-status');
  const btnToggle = document.getElementById('btn-player-toggle');
  const iconPause = document.getElementById('icon-player-pause');
  const iconPlay = document.getElementById('icon-player-play');

  const btnSoundscape = document.getElementById('btn-soundscape');
  const emojiEl = document.getElementById('soundscape-emoji');
  const labelEl = document.getElementById('soundscape-label');

  const btnHeaderSound = document.getElementById('btn-header-sound');
  const headerEmoji = document.getElementById('header-sound-emoji');
  const headerLabel = document.getElementById('header-sound-label');

  document.body.classList.toggle('has-sound-player', isActive);
  document.documentElement.classList.toggle('has-sound-player', isActive);

  if (miniPlayer) {
    miniPlayer.hidden = !isActive;
  }

  if (isActive) {
    if (trackTitle) trackTitle.textContent = `${state.meta.emoji} ${state.meta.label}`;
    if (trackStatus) {
      trackStatus.textContent = state.paused ? 'Paused' : 'Playing in background';
      trackStatus.classList.toggle('is-paused', state.paused);
    }
    if (eqBars) eqBars.classList.toggle('is-paused', state.paused);
    if (iconPause) iconPause.hidden = state.paused;
    if (iconPlay) iconPlay.hidden = !state.paused;
    if (btnToggle) {
      btnToggle.setAttribute(
        'aria-label',
        state.paused ? 'Resume ambient sound' : 'Pause ambient sound'
      );
    }
  }

  if (emojiEl) emojiEl.textContent = isActive ? state.meta.emoji : '🎧';
  if (labelEl) labelEl.textContent = isActive ? state.meta.shortLabel : 'Sound';
  if (btnSoundscape) btnSoundscape.classList.toggle('is-active', isActive && !state.paused);

  if (headerEmoji) headerEmoji.textContent = isActive ? state.meta.emoji : '🎧';
  if (headerLabel) headerLabel.textContent = isActive ? state.meta.shortLabel : 'Sound';
  if (btnHeaderSound) btnHeaderSound.classList.toggle('is-active', isActive && !state.paused);
}

function stopQuoteSpeech() {
  if (speechPollTimer) {
    clearInterval(speechPollTimer);
    speechPollTimer = null;
  }
  const nativeBridge = getAndroidNativeBridge();
  if (nativeBridge && typeof nativeBridge.stopSpeaking === 'function') {
    nativeBridge.stopSpeaking();
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
  updateListenButtonUI(false);
}

function toggleSpeakQuote(quote, author) {
  if (isSpeakingAloud) {
    stopQuoteSpeech();
    return;
  }

  const spokenText = `${quote} ... By ${author}.`;
  const nativeBridge = getAndroidNativeBridge();

  if (nativeBridge && typeof nativeBridge.speakQuote === 'function') {
    const started = nativeBridge.speakQuote(spokenText);
    if (started) {
      updateListenButtonUI(true);
      if (speechPollTimer) clearInterval(speechPollTimer);
      let ticks = 0;
      speechPollTimer = setInterval(() => {
        ticks += 1;
        // Wait 1.5s before polling so async TTS engine initialization can begin
        if (ticks > 3 && typeof nativeBridge.isSpeaking === 'function' && !nativeBridge.isSpeaking()) {
          stopQuoteSpeech();
        }
      }, 500);
      return;
    }
  }

  if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = 0.88;
    utterance.pitch = 0.98;
    utterance.onend = () => updateListenButtonUI(false);
    utterance.onerror = () => updateListenButtonUI(false);
    updateListenButtonUI(true);
    window.speechSynthesis.speak(utterance);
    return;
  }

  showToast('Text-to-speech is not available on this device');
}

// ==========================================================================
// 9. Saved Favorites Sanctuary (Stores ONLY Quote + Author — Zero Mood Tracking)
// ==========================================================================

async function loadFavoriteQuotes() {
  const nativeBridge = getAndroidNativeBridge();
  const invoke = getTauriInvoke();

  if (nativeBridge && typeof nativeBridge.getFavoritesJson === 'function') {
    try {
      const parsed = JSON.parse(nativeBridge.getFavoritesJson());
      if (Array.isArray(parsed)) {
        favoriteQuotes = parsed;
      }
    } catch (e) {
      console.warn('Android getFavoritesJson error:', e);
    }
  } else if (invoke) {
    try {
      const list = await invoke('get_favorites');
      if (Array.isArray(list)) {
        favoriteQuotes = list;
      }
    } catch (e) {
      console.warn('Tauri get_favorites notice:', e);
    }
  }

  updateFavoritesHeaderBadge();
  syncFavoriteButtonState();
}

async function persistFavoriteQuotes(updatedList) {
  favoriteQuotes = updatedList;
  const nativeBridge = getAndroidNativeBridge();
  const invoke = getTauriInvoke();

  if (nativeBridge && typeof nativeBridge.saveFavoritesJson === 'function') {
    try {
      const savedJson = nativeBridge.saveFavoritesJson(JSON.stringify(favoriteQuotes));
      const parsed = JSON.parse(savedJson);
      if (Array.isArray(parsed)) {
        favoriteQuotes = parsed;
      }
    } catch (e) {
      console.warn('Android saveFavoritesJson error:', e);
    }
  }

  if (invoke) {
    try {
      const saved = await invoke('save_favorites', { favorites: favoriteQuotes });
      if (Array.isArray(saved) && !nativeBridge) {
        favoriteQuotes = saved;
      }
    } catch (e) {
      console.warn('Tauri save_favorites notice:', e);
    }
  }

  updateFavoritesHeaderBadge();
  syncFavoriteButtonState();
}

function isQuoteFavorited(quote) {
  const target = (quote || '').trim();
  return favoriteQuotes.some((f) => f.quote.trim() === target);
}

function syncFavoriteButtonState() {
  const btn = document.getElementById('btn-favorite-quote');
  const quoteEl = document.getElementById('quote-text');
  if (!btn || !quoteEl) return;

  const saved = isQuoteFavorited(quoteEl.textContent);
  btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
  btn.setAttribute('aria-label', saved ? 'Remove quote from favorites' : 'Save quote to favorites');
}

function updateFavoritesHeaderBadge() {
  const badge = document.getElementById('favorites-count-badge');
  if (!badge) return;

  badge.textContent = String(favoriteQuotes.length);
  badge.classList.toggle('is-active', favoriteQuotes.length > 0);
}

async function toggleCurrentQuoteFavorite(quote, author) {
  const cleanQuote = (quote || '').trim();
  if (!cleanQuote) return;

  const alreadySaved = isQuoteFavorited(cleanQuote);
  let nextList;
  if (alreadySaved) {
    nextList = favoriteQuotes.filter((f) => f.quote.trim() !== cleanQuote);
  } else {
    nextList = [{ quote: cleanQuote, author: (author || 'Timeless Wisdom').trim() }, ...favoriteQuotes];
  }

  await persistFavoriteQuotes(nextList);
  showToast(alreadySaved ? 'Removed from Saved Reflections' : 'Saved to Reflections 💚');
}

function renderFavoritesDialogList() {
  const listEl = document.getElementById('favorites-list');
  const emptyEl = document.getElementById('favorites-empty-state');
  if (!listEl || !emptyEl) return;

  listEl.innerHTML = '';

  if (favoriteQuotes.length === 0) {
    emptyEl.hidden = false;
    listEl.hidden = true;
    return;
  }

  emptyEl.hidden = true;
  listEl.hidden = false;

  favoriteQuotes.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'favorite-item-card';
    card.setAttribute('role', 'listitem');

    const quoteP = document.createElement('p');
    quoteP.className = 'favorite-item-quote';
    quoteP.textContent = `“${item.quote}”`;

    const footer = document.createElement('div');
    footer.className = 'favorite-item-footer';

    const authorSpan = document.createElement('span');
    authorSpan.className = 'favorite-item-author';
    authorSpan.textContent = `— ${item.author}`;

    const actions = document.createElement('div');
    actions.className = 'favorite-item-actions';

    const listenBtn = document.createElement('button');
    listenBtn.type = 'button';
    listenBtn.className = 'btn-fav-mini';
    listenBtn.textContent = 'Listen';
    listenBtn.addEventListener('click', () => {
      stopQuoteSpeech();
      toggleSpeakQuote(item.quote, item.author);
    });

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'btn-fav-mini';
    shareBtn.textContent = 'Share';
    shareBtn.addEventListener('click', () => {
      shareQuoteCard({
        quote: item.quote,
        author: item.author,
        subtitle: 'Saved Reflection',
        nativeBridge: getAndroidNativeBridge(),
        onToast: showToast
      });
    });

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-fav-mini';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', () => {
      copyTextHelper(item.quote, item.author);
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-fav-mini remove';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => {
      const next = favoriteQuotes.filter((_, idx) => idx !== index);
      await persistFavoriteQuotes(next);
      renderFavoritesDialogList();
      showToast('Removed from Saved Reflections');
    });

    actions.append(listenBtn, shareBtn, copyBtn, removeBtn);
    footer.append(authorSpan, actions);
    card.append(quoteP, footer);
    listEl.appendChild(card);
  });
}

// ==========================================================================
// 10. Daily Mood Reminder Settings (Morning, Afternoon, Evening, Night + Custom)
// ==========================================================================

async function loadReminderSettings() {
  const androidBridge = getAndroidReminderBridge();
  const invoke = getTauriInvoke();

  if (androidBridge) {
    try {
      const jsonStr = androidBridge.getRemindersJson();
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed) && parsed.length > 0) {
        reminderSlots = parsed;
      }
    } catch (e) {
      console.warn('Android reminder load error, falling back to defaults:', e);
    }
  } else if (invoke) {
    try {
      const slots = await invoke('get_reminders');
      if (Array.isArray(slots) && slots.length > 0) {
        reminderSlots = slots;
      }
    } catch (e) {
      console.warn('Tauri get_reminders invoke error, using defaults:', e);
    }
  }

  updateReminderHeaderBadge();
}

function updateReminderHeaderBadge() {
  const badge = document.getElementById('reminder-active-badge');
  if (!badge) return;

  const activeCount = reminderSlots.filter((s) => s.enabled).length;
  if (activeCount > 0) {
    badge.textContent = `${activeCount} on`;
    badge.classList.add('is-active');
  } else {
    badge.textContent = 'Off';
    badge.classList.remove('is-active');
  }
}

function renderReminderDialogSlots() {
  const listEl = document.getElementById('reminder-slots-list');
  const btnAdd = document.getElementById('btn-add-reminder');
  if (!listEl) return;

  listEl.innerHTML = '';

  draftReminderSlots.forEach((slot, idx) => {
    const row = document.createElement('div');
    row.className = `reminder-slot-row${slot.enabled ? ' is-enabled' : ''}`;

    const info = document.createElement('div');
    info.className = 'slot-info';

    const emojiSpan = document.createElement('span');
    emojiSpan.className = 'slot-emoji';
    emojiSpan.setAttribute('aria-hidden', 'true');
    emojiSpan.textContent = slot.emoji || '🔔';

    const textGroup = document.createElement('div');
    textGroup.className = 'slot-text-group';

    if (slot.is_preset) {
      const titleSpan = document.createElement('span');
      titleSpan.className = 'slot-label';
      titleSpan.textContent = slot.label;
      textGroup.appendChild(titleSpan);
    } else {
      const labelInput = document.createElement('input');
      labelInput.type = 'text';
      labelInput.className = 'slot-label-input';
      labelInput.value = slot.label;
      labelInput.maxLength = 24;
      labelInput.setAttribute('aria-label', 'Custom reminder label');
      labelInput.addEventListener('input', (e) => {
        draftReminderSlots[idx].label = e.target.value;
      });
      textGroup.appendChild(labelInput);
    }

    const hintSpan = document.createElement('span');
    hintSpan.className = 'slot-hint';
    hintSpan.textContent = 'Daily check-in';
    textGroup.appendChild(hintSpan);

    info.appendChild(emojiSpan);
    info.appendChild(textGroup);

    const controls = document.createElement('div');
    controls.className = 'slot-controls';

    const timeInput = document.createElement('input');
    timeInput.type = 'time';
    timeInput.className = 'slot-time-input';
    timeInput.value = slot.time;
    timeInput.required = true;
    timeInput.setAttribute('aria-label', `${slot.label} reminder time`);
    timeInput.addEventListener('change', (e) => {
      if (e.target.value) {
        draftReminderSlots[idx].time = e.target.value;
      }
    });

    const toggleLabel = document.createElement('label');
    toggleLabel.className = 'slot-toggle-label';
    toggleLabel.setAttribute('title', `Enable ${slot.label} reminder`);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'reminder-checkbox';
    checkbox.checked = Boolean(slot.enabled);
    checkbox.setAttribute('aria-label', `Enable ${slot.label} reminder`);
    checkbox.addEventListener('change', (e) => {
      draftReminderSlots[idx].enabled = e.target.checked;
      row.classList.toggle('is-enabled', e.target.checked);
    });

    toggleLabel.appendChild(checkbox);
    controls.appendChild(timeInput);
    controls.appendChild(toggleLabel);

    if (!slot.is_preset) {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-remove-slot';
      removeBtn.setAttribute('aria-label', `Remove ${slot.label} reminder`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        draftReminderSlots.splice(idx, 1);
        renderReminderDialogSlots();
      });
      controls.appendChild(removeBtn);
    }

    row.appendChild(info);
    row.appendChild(controls);
    listEl.appendChild(row);
  });

  if (btnAdd) {
    btnAdd.disabled = draftReminderSlots.length >= MAX_DAILY_REMINDERS;
  }
}

function addCustomReminderSlot() {
  if (draftReminderSlots.length >= MAX_DAILY_REMINDERS) {
    showToast(`Up to ${MAX_DAILY_REMINDERS} daily reminders supported 🌿`);
    return;
  }

  const customIndex = draftReminderSlots.filter((s) => !s.is_preset).length + 1;
  draftReminderSlots.push({
    id: `custom_${Date.now()}_${customIndex}`,
    label: `Check-in ${customIndex}`,
    emoji: '🔔',
    time: '16:00',
    enabled: true,
    is_preset: false,
    message: 'Pause for a calm breath — tap to select your mood and receive motivation.'
  });
  renderReminderDialogSlots();
}

async function ensureWebNotificationPermissionIfNeeded(hasEnabledSlots) {
  if (!hasEnabledSlots) return;
  if (getAndroidReminderBridge()) return;
  if ('Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch (_) {}
  }
}

async function saveReminderSettings() {
  const cleaned = draftReminderSlots.map((slot, i) => ({
    ...slot,
    label: (slot.label || '').trim() || `Check-in ${i + 1}`,
    time: slot.time || '09:00',
    enabled: Boolean(slot.enabled)
  }));

  const hasEnabled = cleaned.some((s) => s.enabled);
  await ensureWebNotificationPermissionIfNeeded(hasEnabled);

  const androidBridge = getAndroidReminderBridge();
  const invoke = getTauriInvoke();

  if (androidBridge) {
    try {
      const savedJson = androidBridge.saveRemindersJson(JSON.stringify(cleaned));
      const parsed = JSON.parse(savedJson);
      reminderSlots = Array.isArray(parsed) ? parsed : cleaned;
    } catch (e) {
      console.warn('Android saveRemindersJson error:', e);
      reminderSlots = cleaned;
    }
  } else {
    reminderSlots = cleaned;
  }

  if (invoke) {
    try {
      const saved = await invoke('save_reminders', { reminders: reminderSlots });
      if (Array.isArray(saved) && !androidBridge) {
        reminderSlots = saved;
      }
    } catch (e) {
      console.warn('Tauri save_reminders invoke notice:', e);
    }
  }

  updateReminderHeaderBadge();

  const dialog = document.getElementById('reminder-dialog');
  if (dialog && dialog.open) {
    dialog.close('saved');
  }

  const activeCount = reminderSlots.filter((s) => s.enabled).length;
  if (activeCount > 0) {
    showToast(`${activeCount} daily reminder${activeCount > 1 ? 's' : ''} scheduled 🔔`);
  } else {
    showToast('All daily reminders turned off 🌿');
  }
}

async function triggerTestReminder() {
  const androidBridge = getAndroidReminderBridge();
  if (androidBridge) {
    const sent = androidBridge.sendTestNotification();
    if (sent) {
      showToast('Test notification sent! Check your status bar 🔔');
    } else {
      showToast('Please allow notifications when prompted 🔔');
    }
    return;
  }

  if ('Notification' in window) {
    if (Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    if (Notification.permission === 'granted') {
      new Notification('🌿 moTway8 • Mindful Check-in', {
        body: 'How does your heart feel right now? Tap to select your mood.',
        icon: '/assets/icon.png'
      });
      showToast('Test notification sent! 🔔');
      return;
    }
  }

  showToast('Reminder preview: Time to check in with your mood 🌿');
}

function startWebFallbackTicker() {
  if (getAndroidReminderBridge()) return;
  if (browserReminderTimer) clearInterval(browserReminderTimer);

  browserReminderTimer = setInterval(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const hhmm = `${hh}:${mm}`;
    const minuteKey = `${now.toDateString()}_${hhmm}`;

    if (minuteKey === lastTriggeredMinuteKey) return;

    const matching = reminderSlots.filter((s) => s.enabled && s.time === hhmm);
    if (matching.length > 0) {
      lastTriggeredMinuteKey = minuteKey;
      matching.forEach((slot) => {
        if ('Notification' in window && Notification.permission === 'granted') {
          const notif = new Notification(`${slot.emoji} moTway8 • ${slot.label} Check-in`, {
            body: slot.message,
            icon: '/assets/icon.png'
          });
          notif.onclick = () => {
            window.focus();
            showMoodsScreen();
          };
        } else {
          showToast(`${slot.emoji} ${slot.label}: How does your heart feel right now?`);
        }
      });
    }
  }, 15000);
}

// 11. Toast notification helper
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toast-text');
  if (!toast || !toastText) return;

  toastText.textContent = message;
  toast.classList.add('show');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2600);
}

// Start application when DOM is ready
window.addEventListener('DOMContentLoaded', initApp);
