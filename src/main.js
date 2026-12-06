// moTway8: Mindful Motivation
// Pair programming with Tauri & Rust

// Hardcoded static fallback dataset (in case Tauri IPC is delayed or running in web preview)
let MOODS_DATA = null;
let currentMoodId = null;
let lastQuoteIndex = -1;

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

// Helper to check if Tauri invoke is available
function getTauriInvoke() {
  if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
    return window.__TAURI__.core.invoke;
  }
  if (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function') {
    return window.__TAURI__.invoke;
  }
  return null;
}

// Helper to check if Android native ReminderBridge is attached
function getAndroidReminderBridge() {
  if (window.MoTwayReminders && typeof window.MoTwayReminders.getRemindersJson === 'function') {
    return window.MoTwayReminders;
  }
  return null;
}

// 1. Initialize application
async function initApp() {
  try {
    // Load bundled static quotes dataset (contains all 10 moods, 205+ quotes each)
    const resp = await fetch('/quotes.json');
    if (resp.ok) {
      MOODS_DATA = await resp.json();
    }
  } catch (err) {
    console.warn("Could not load /quotes.json directly, relying on Tauri backend", err);
  }

  // Setup DOM elements & dialog light-dismiss fallback
  setupUI();
  await renderMoodBubbles();
  await loadReminderSettings();
  startWebFallbackTicker();
}

// 2. Setup event listeners and UI controls
function setupUI() {
  const btnBack = document.getElementById('btn-back');
  const btnChangeMood = document.getElementById('btn-change-mood');
  const btnNewQuote = document.getElementById('btn-new-quote');
  const btnCopyQuote = document.getElementById('btn-copy-quote');

  const btnOpenReminders = document.getElementById('btn-open-reminders');
  const reminderDialog = document.getElementById('reminder-dialog');
  const btnAddReminder = document.getElementById('btn-add-reminder');
  const btnSaveReminders = document.getElementById('btn-save-reminders');
  const btnTestReminder = document.getElementById('btn-test-reminder');

  // Go back to mood bubbles screen
  btnBack.addEventListener('click', showMoodsScreen);
  btnChangeMood.addEventListener('click', showMoodsScreen);

  // New random quote for current mood
  btnNewQuote.addEventListener('click', () => {
    if (currentMoodId) {
      displayRandomQuote(currentMoodId, true);
    }
  });

  // Copy quote to clipboard
  btnCopyQuote.addEventListener('click', copyCurrentQuote);

  // Open Daily Mood Reminders modal
  if (btnOpenReminders && reminderDialog) {
    btnOpenReminders.addEventListener('click', () => {
      draftReminderSlots = structuredClone(reminderSlots);
      renderReminderDialogSlots();
      reminderDialog.showModal();
    });

    // Reset returnValue on close
    reminderDialog.addEventListener('close', () => {
      reminderDialog.returnValue = '';
    });

    // Light-dismiss fallback for engines without native <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      reminderDialog.addEventListener('click', (event) => {
        if (event.target !== reminderDialog) return;
        const rect = reminderDialog.getBoundingClientRect();
        const isDialogContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!isDialogContent) {
          reminderDialog.close();
        }
      });
    }
  }

  if (btnAddReminder) {
    btnAddReminder.addEventListener('click', addCustomReminderSlot);
  }

  if (btnSaveReminders) {
    btnSaveReminders.addEventListener('click', saveReminderSettings);
  }

  if (btnTestReminder) {
    btnTestReminder.addEventListener('click', triggerTestReminder);
  }
}

// 3. Render the top 10 mood bubbles
async function renderMoodBubbles() {
  const container = document.getElementById('bubbles-container');
  if (!container) return;

  container.innerHTML = '';

  const invoke = getTauriInvoke();
  let moodsList = [];

  // Try fetching mood metadata from Rust Tauri command
  if (invoke) {
    try {
      moodsList = await invoke('get_moods');
    } catch (e) {
      console.warn("Tauri get_moods invocation error, falling back to local dataset:", e);
    }
  }

  // Fallback to local dataset if Tauri command returned empty or was unavailable
  if (!moodsList || moodsList.length === 0) {
    if (MOODS_DATA) {
      moodsList = Object.values(MOODS_DATA).map(item => ({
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

  // Render each mood bubble
  moodsList.forEach((mood, index) => {
    const bubble = document.createElement('button');
    bubble.className = 'mood-bubble';
    bubble.type = 'button';
    bubble.setAttribute('aria-label', `Select mood: ${mood.name}`);
    
    // Set custom CSS properties for individual bubble aura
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

    // Tap bubble to view motivation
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

  // Retrieve mood details
  let mood = null;
  if (MOODS_DATA && MOODS_DATA[moodId]) {
    mood = MOODS_DATA[moodId].mood;
  }

  // Update badge UI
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

  // Transition screens
  const screenMoods = document.getElementById('screen-moods');
  const screenQuote = document.getElementById('screen-quote');

  screenMoods.classList.remove('active');
  screenMoods.setAttribute('hidden', '');

  screenQuote.removeAttribute('hidden');
  screenQuote.classList.add('active');

  // Load and show random motivational quote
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

  // 1. Try Rust Tauri IPC command
  const invoke = getTauriInvoke();
  if (invoke) {
    try {
      const result = await invoke('get_random_quote', { moodId });
      if (result && result.quote) {
        chosenQuote = result;
      }
    } catch (e) {
      console.warn("Tauri get_random_quote invoke error, falling back:", e);
    }
  }

  // 2. Fallback to bundled dataset if needed or for client-side non-repeating index
  if (!chosenQuote && MOODS_DATA && MOODS_DATA[moodId]) {
    const list = MOODS_DATA[moodId].quotes;
    if (list && list.length > 0) {
      let nextIdx = Math.floor(Math.random() * list.length);
      // Avoid immediate repeat
      if (nextIdx === lastQuoteIndex && list.length > 1) {
        nextIdx = (nextIdx + 1) % list.length;
      }
      lastQuoteIndex = nextIdx;
      chosenQuote = list[nextIdx];
    }
  }

  // Apply quote to DOM
  setTimeout(() => {
    if (chosenQuote) {
      quoteText.textContent = chosenQuote.quote;
      quoteAuthor.textContent = chosenQuote.author || "Timeless Wisdom";
    } else {
      quoteText.textContent = "Peace begins the moment you choose not to allow another person or an event to control your emotions.";
      quoteAuthor.textContent = "Pema Chödrön";
    }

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

  const screenMoods = document.getElementById('screen-moods');
  const screenQuote = document.getElementById('screen-quote');

  screenQuote.classList.remove('active');
  screenQuote.setAttribute('hidden', '');

  screenMoods.removeAttribute('hidden');
  screenMoods.classList.add('active');
}

// 7. Copy quote to clipboard & show toast
async function copyCurrentQuote() {
  const quoteText = document.getElementById('quote-text').textContent.trim();
  const quoteAuthor = document.getElementById('quote-author').textContent.trim();
  const textToCopy = `"${quoteText}"\n— ${quoteAuthor}`;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(textToCopy);
    } else {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast("Quote copied to clipboard 🕊️");
  } catch (err) {
    showToast("Quote ready in your heart ✨");
  }
}

// ==========================================================================
// 8. Daily Mood Reminder Settings (Multiple per day: Morning, Afternoon, Evening, Night + Custom)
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
      console.warn("Android reminder load error, falling back to defaults:", e);
    }
  } else if (invoke) {
    try {
      const slots = await invoke('get_reminders');
      if (Array.isArray(slots) && slots.length > 0) {
        reminderSlots = slots;
      }
    } catch (e) {
      console.warn("Tauri get_reminders invoke error, using defaults:", e);
    }
  }

  updateReminderHeaderBadge();
}

function updateReminderHeaderBadge() {
  const badge = document.getElementById('reminder-active-badge');
  if (!badge) return;

  const activeCount = reminderSlots.filter(s => s.enabled).length;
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

  const customIndex = draftReminderSlots.filter(s => !s.is_preset).length + 1;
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
  if (getAndroidReminderBridge()) {
    // Android handles POST_NOTIFICATIONS via ReminderBridge
    return;
  }
  if ('Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch (_) {
      // Ignore permission prompt errors in restricted webviews
    }
  }
}

async function saveReminderSettings() {
  // Normalize empty custom labels before saving
  const cleaned = draftReminderSlots.map((slot, i) => ({
    ...slot,
    label: (slot.label || '').trim() || `Check-in ${i + 1}`,
    time: slot.time || '09:00',
    enabled: Boolean(slot.enabled)
  }));

  const hasEnabled = cleaned.some(s => s.enabled);
  await ensureWebNotificationPermissionIfNeeded(hasEnabled);

  const androidBridge = getAndroidReminderBridge();
  const invoke = getTauriInvoke();

  if (androidBridge) {
    try {
      const savedJson = androidBridge.saveRemindersJson(JSON.stringify(cleaned));
      const parsed = JSON.parse(savedJson);
      if (Array.isArray(parsed)) {
        reminderSlots = parsed;
      } else {
        reminderSlots = cleaned;
      }
    } catch (e) {
      console.warn("Android saveRemindersJson error:", e);
      reminderSlots = cleaned;
    }
  } else {
    reminderSlots = cleaned;
  }

  // Also sync to Tauri Rust config file if available
  if (invoke) {
    try {
      const saved = await invoke('save_reminders', { reminders: reminderSlots });
      if (Array.isArray(saved) && !androidBridge) {
        reminderSlots = saved;
      }
    } catch (e) {
      console.warn("Tauri save_reminders invoke notice:", e);
    }
  }

  updateReminderHeaderBadge();

  const dialog = document.getElementById('reminder-dialog');
  if (dialog && dialog.open) {
    dialog.close('saved');
  }

  const activeCount = reminderSlots.filter(s => s.enabled).length;
  if (activeCount > 0) {
    showToast(`${activeCount} daily reminder${activeCount > 1 ? 's' : ''} scheduled 🔔`);
  } else {
    showToast("All daily reminders turned off 🌿");
  }
}

async function triggerTestReminder() {
  const androidBridge = getAndroidReminderBridge();
  if (androidBridge) {
    const sent = androidBridge.sendTestNotification();
    if (sent) {
      showToast("Test notification sent! Check your status bar 🔔");
    } else {
      showToast("Please allow notifications when prompted 🔔");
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
      showToast("Test notification sent! 🔔");
      return;
    }
  }

  showToast("Reminder preview: Time to check in with your mood 🌿");
}

// Lightweight in-session ticker for browser / desktop preview
function startWebFallbackTicker() {
  if (getAndroidReminderBridge()) {
    // Android uses native AlarmManager + BroadcastReceiver (works even when app is closed)
    return;
  }
  if (browserReminderTimer) clearInterval(browserReminderTimer);

  browserReminderTimer = setInterval(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const hhmm = `${hh}:${mm}`;
    const minuteKey = `${now.toDateString()}_${hhmm}`;

    if (minuteKey === lastTriggeredMinuteKey) return;

    const matching = reminderSlots.filter(s => s.enabled && s.time === hhmm);
    if (matching.length > 0) {
      lastTriggeredMinuteKey = minuteKey;
      matching.forEach(slot => {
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

// 9. Toast notification helper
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
