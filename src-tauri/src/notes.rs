use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct OfflineNote {
    pub id: String,
    pub phrase: String,
    pub note: String,
    pub created_at: u64,
}

fn unix_timestamp_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn load_notes(path: &Path) -> Result<Vec<OfflineNote>, String> {
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(path).map_err(|e| format!("read offline notes: {e}"))?;
    if raw.trim().is_empty() {
        return Ok(Vec::new());
    }
    serde_json::from_str(&raw).map_err(|e| format!("parse offline notes: {e}"))
}

pub fn save_note(path: &Path, phrase: &str, note: &str) -> Result<OfflineNote, String> {
    let clean_phrase = phrase.trim();
    let clean_note = note.trim();
    if clean_phrase.is_empty() {
        return Err("phrase is required".to_string());
    }
    if clean_phrase.chars().count() > 200 {
        return Err("phrase must not exceed 200 characters".to_string());
    }
    if clean_note.chars().count() > 1000 {
        return Err("note must not exceed 1000 characters".to_string());
    }

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create app data dir: {e}"))?;
    }

    let mut notes = load_notes(path)?;
    let ts = unix_timestamp_secs();
    let created = OfflineNote {
        id: format!("note-{ts}-{}", notes.len() + 1),
        phrase: clean_phrase.to_string(),
        note: clean_note.to_string(),
        created_at: ts,
    };
    notes.insert(0, created.clone());

    let encoded = serde_json::to_string_pretty(&notes).map_err(|e| format!("encode notes: {e}"))?;
    fs::write(path, encoded).map_err(|e| format!("write offline notes: {e}"))?;
    Ok(created)
}

pub fn delete_note(path: &Path, id: &str) -> Result<bool, String> {
    let mut notes = load_notes(path)?;
    let before = notes.len();
    notes.retain(|item| item.id != id);
    if notes.len() == before {
        return Ok(false);
    }
    let encoded = serde_json::to_string_pretty(&notes).map_err(|e| format!("encode notes: {e}"))?;
    fs::write(path, encoded).map_err(|e| format!("write offline notes: {e}"))?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_save_load_delete() {
        let dir = std::env::temp_dir().join(format!("english_path_notes_{}", unix_timestamp_secs()));
        let file = dir.join("notes.json");

        let saved = save_note(&file, "  break the ice ", "Bat chuyen tu nhien").expect("save failed");
        assert_eq!(saved.phrase, "break the ice");

        let list = load_notes(&file).expect("load failed");
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].id, saved.id);

        let removed = delete_note(&file, &saved.id).expect("delete failed");
        assert!(removed);
        assert!(load_notes(&file).expect("reload failed").is_empty());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_empty_phrase() {
        let file = std::env::temp_dir().join("english_path_empty_test.json");
        let err = save_note(&file, "   ", "note").expect_err("expected validation error");
        assert_eq!(err, "phrase is required");
    }
}
