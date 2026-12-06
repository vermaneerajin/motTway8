mod favorites;
mod quotes;
mod reminders;

use favorites::{
    apply_toggle_favorite, load_favorites_from_disk, save_favorites_to_disk, FavoriteQuote,
};
use quotes::{get_all_moods, get_random_quote_for_mood, MoodInfo, QuoteItem};
use reminders::{load_reminders_from_disk, save_reminders_to_disk, ReminderSlot};
use tauri::AppHandle;

#[tauri::command]
fn get_moods() -> Vec<MoodInfo> {
    get_all_moods()
}

#[tauri::command]
fn get_random_quote(mood_id: String) -> Option<QuoteItem> {
    get_random_quote_for_mood(&mood_id)
}

#[tauri::command]
fn get_total_quotes_count() -> usize {
    let moods = get_all_moods();
    moods.iter().map(|m| m.quote_count).sum()
}

#[tauri::command]
fn get_reminders(app: AppHandle) -> Vec<ReminderSlot> {
    load_reminders_from_disk(&app)
}

#[tauri::command]
fn save_reminders(app: AppHandle, reminders: Vec<ReminderSlot>) -> Result<Vec<ReminderSlot>, String> {
    save_reminders_to_disk(&app, reminders)
}

#[tauri::command]
fn get_favorites(app: AppHandle) -> Vec<FavoriteQuote> {
    load_favorites_from_disk(&app)
}

#[tauri::command]
fn save_favorites(app: AppHandle, favorites: Vec<FavoriteQuote>) -> Result<Vec<FavoriteQuote>, String> {
    save_favorites_to_disk(&app, favorites)
}

#[tauri::command]
fn toggle_favorite(
    app: AppHandle,
    quote: String,
    author: String,
) -> Result<Vec<FavoriteQuote>, String> {
    let current = load_favorites_from_disk(&app);
    let updated = apply_toggle_favorite(current, &quote, &author);
    save_favorites_to_disk(&app, updated)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_moods,
            get_random_quote,
            get_total_quotes_count,
            get_reminders,
            save_reminders,
            get_favorites,
            save_favorites,
            toggle_favorite
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
