use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ReminderSlot {
    pub id: String,
    pub label: String,
    pub emoji: String,
    pub time: String, // "HH:MM" 24-hour format
    pub enabled: bool,
    pub is_preset: bool,
    pub message: String,
}

pub fn default_reminder_slots() -> Vec<ReminderSlot> {
    vec![
        ReminderSlot {
            id: "morning".to_string(),
            label: "Morning".to_string(),
            emoji: "🌅".to_string(),
            time: "08:30".to_string(),
            enabled: false,
            is_preset: true,
            message: "Good morning! How does your heart feel as your day begins?".to_string(),
        },
        ReminderSlot {
            id: "afternoon".to_string(),
            label: "Afternoon".to_string(),
            emoji: "☀️".to_string(),
            time: "13:30".to_string(),
            enabled: false,
            is_preset: true,
            message: "Midday pause — take a gentle breath and check in with your mood.".to_string(),
        },
        ReminderSlot {
            id: "evening".to_string(),
            label: "Evening".to_string(),
            emoji: "🌇".to_string(),
            time: "18:30".to_string(),
            enabled: false,
            is_preset: true,
            message: "Evening unwind — select your mood for a grounding reflection.".to_string(),
        },
        ReminderSlot {
            id: "night".to_string(),
            label: "Before Night".to_string(),
            emoji: "🌙".to_string(),
            time: "21:30".to_string(),
            enabled: false,
            is_preset: true,
            message: "Before you rest tonight, check in with your mood for peaceful thoughts."
                .to_string(),
        },
    ]
}

pub fn is_valid_time_24h(value: &str) -> bool {
    let parts: Vec<&str> = value.split(':').collect();
    if parts.len() != 2 {
        return false;
    }
    if parts[0].len() != 2 || parts[1].len() != 2 {
        return false;
    }
    match (parts[0].parse::<u8>(), parts[1].parse::<u8>()) {
        (Ok(h), Ok(m)) => h < 24 && m < 60,
        _ => false,
    }
}

pub fn sanitize_reminders(slots: Vec<ReminderSlot>) -> Vec<ReminderSlot> {
    let defaults = default_reminder_slots();
    let mut sanitized: Vec<ReminderSlot> = slots
        .into_iter()
        .take(8)
        .filter_map(|mut s| {
            let trimmed_label = s.label.trim().to_string();
            if trimmed_label.is_empty() || !is_valid_time_24h(&s.time) {
                return None;
            }
            s.label = trimmed_label;
            if s.emoji.trim().is_empty() {
                s.emoji = "🔔".to_string();
            }
            if s.message.trim().is_empty() {
                s.message =
                    "Take a calm breath — tap to select your mood and receive motivation."
                        .to_string();
            }
            Some(s)
        })
        .collect();

    if sanitized.is_empty() {
        return defaults;
    }

    // Ensure the 4 core presets always exist in canonical order first
    for preset in defaults.into_iter().rev() {
        if !sanitized.iter().any(|item| item.id == preset.id) {
            sanitized.insert(0, preset);
        }
    }

    sanitized
}

fn reminders_file_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join("reminders.json"))
}

pub fn load_reminders_from_disk(app: &AppHandle) -> Vec<ReminderSlot> {
    if let Some(path) = reminders_file_path(app) {
        if let Ok(raw) = fs::read_to_string(path) {
            if let Ok(parsed) = serde_json::from_str::<Vec<ReminderSlot>>(&raw) {
                return sanitize_reminders(parsed);
            }
        }
    }
    default_reminder_slots()
}

pub fn save_reminders_to_disk(
    app: &AppHandle,
    slots: Vec<ReminderSlot>,
) -> Result<Vec<ReminderSlot>, String> {
    let clean = sanitize_reminders(slots);
    if let Some(path) = reminders_file_path(app) {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let json = serde_json::to_string_pretty(&clean).map_err(|e| e.to_string())?;
        fs::write(path, json).map_err(|e| e.to_string())?;
    }
    Ok(clean)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_presets_cover_four_dayparts() {
        let slots = default_reminder_slots();
        assert_eq!(slots.len(), 4);
        let ids: Vec<&str> = slots.iter().map(|s| s.id.as_str()).collect();
        assert_eq!(ids, vec!["morning", "afternoon", "evening", "night"]);
        for slot in slots {
            assert!(is_valid_time_24h(&slot.time));
            assert!(!slot.enabled);
        }
    }

    #[test]
    fn test_time_validation() {
        assert!(is_valid_time_24h("00:00"));
        assert!(is_valid_time_24h("08:30"));
        assert!(is_valid_time_24h("23:59"));
        assert!(!is_valid_time_24h("24:00"));
        assert!(!is_valid_time_24h("8:30"));
        assert!(!is_valid_time_24h("12:60"));
        assert!(!is_valid_time_24h("invalid"));
    }

    #[test]
    fn test_sanitize_preserves_presets_and_custom_slots() {
        let mut custom = default_reminder_slots();
        custom[0].enabled = true;
        custom[0].time = "07:45".to_string();
        custom.push(ReminderSlot {
            id: "custom_1".to_string(),
            label: "Mid-Morning".to_string(),
            emoji: "🍵".to_string(),
            time: "11:00".to_string(),
            enabled: true,
            is_preset: false,
            message: "".to_string(),
        });

        let cleaned = sanitize_reminders(custom);
        assert_eq!(cleaned.len(), 5);
        assert!(cleaned[0].enabled);
        assert_eq!(cleaned[0].time, "07:45");
        assert_eq!(cleaned[4].id, "custom_1");
        assert!(!cleaned[4].message.is_empty());
    }
}
