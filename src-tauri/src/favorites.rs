use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

/// Stores ONLY the bookmarked quote text and author — never stores user mood history.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct FavoriteQuote {
    pub quote: String,
    pub author: String,
}

pub fn sanitize_favorites(items: Vec<FavoriteQuote>) -> Vec<FavoriteQuote> {
    let mut seen = std::collections::HashSet::new();
    let mut out = Vec::new();
    for item in items {
        let q = item.quote.trim().to_string();
        let a = item.author.trim().to_string();
        if q.is_empty() {
            continue;
        }
        let author = if a.is_empty() {
            "Timeless Wisdom".to_string()
        } else {
            a
        };
        if seen.insert(q.clone()) {
            out.push(FavoriteQuote { quote: q, author });
        }
    }
    out
}

pub fn apply_toggle_favorite(
    mut current: Vec<FavoriteQuote>,
    quote: &str,
    author: &str,
) -> Vec<FavoriteQuote> {
    let q = quote.trim();
    if q.is_empty() {
        return sanitize_favorites(current);
    }
    if let Some(pos) = current.iter().position(|f| f.quote.trim() == q) {
        current.remove(pos);
    } else {
        let a = author.trim();
        current.insert(
            0,
            FavoriteQuote {
                quote: q.to_string(),
                author: if a.is_empty() {
                    "Timeless Wisdom".to_string()
                } else {
                    a.to_string()
                },
            },
        );
    }
    sanitize_favorites(current)
}

fn favorites_file_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join("favorites.json"))
}

pub fn load_favorites_from_disk(app: &AppHandle) -> Vec<FavoriteQuote> {
    if let Some(path) = favorites_file_path(app) {
        if let Ok(raw) = fs::read_to_string(path) {
            if let Ok(parsed) = serde_json::from_str::<Vec<FavoriteQuote>>(&raw) {
                return sanitize_favorites(parsed);
            }
        }
    }
    Vec::new()
}

pub fn save_favorites_to_disk(
    app: &AppHandle,
    items: Vec<FavoriteQuote>,
) -> Result<Vec<FavoriteQuote>, String> {
    let clean = sanitize_favorites(items);
    if let Some(path) = favorites_file_path(app) {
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
    fn test_toggle_favorite_adds_and_removes() {
        let list = Vec::new();
        let added = apply_toggle_favorite(list, "Smile, breathe and go slowly.", "Thich Nhat Hanh");
        assert_eq!(added.len(), 1);
        assert_eq!(added[0].author, "Thich Nhat Hanh");

        let removed = apply_toggle_favorite(added, "Smile, breathe and go slowly.", "Thich Nhat Hanh");
        assert!(removed.is_empty());
    }

    #[test]
    fn test_sanitize_deduplicates_and_ignores_empty() {
        let raw = vec![
            FavoriteQuote {
                quote: "  Nature does not hurry. ".to_string(),
                author: "Lao Tzu".to_string(),
            },
            FavoriteQuote {
                quote: "Nature does not hurry.".to_string(),
                author: "Lao Tzu".to_string(),
            },
            FavoriteQuote {
                quote: "   ".to_string(),
                author: "Unknown".to_string(),
            },
        ];
        let clean = sanitize_favorites(raw);
        assert_eq!(clean.len(), 1);
        assert_eq!(clean[0].quote, "Nature does not hurry.");
    }
}
