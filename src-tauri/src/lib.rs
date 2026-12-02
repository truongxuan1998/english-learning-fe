mod notes;

use notes::OfflineNote;
use serde::Serialize;
use std::path::PathBuf;
use tauri::Manager;

#[derive(Serialize)]
pub struct PlatformInfo {
    pub os: &'static str,
    pub arch: &'static str,
    pub is_tauri: bool,
}

fn notes_file_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("resolve app_data_dir: {e}"))?;
    Ok(dir.join("offline_notes.json"))
}

#[tauri::command]
fn get_platform_info() -> PlatformInfo {
    PlatformInfo {
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        is_tauri: true,
    }
}

#[tauri::command]
fn list_offline_notes(app: tauri::AppHandle) -> Result<Vec<OfflineNote>, String> {
    let path = notes_file_path(&app)?;
    notes::load_notes(&path)
}

#[tauri::command]
fn save_offline_note(app: tauri::AppHandle, phrase: String, note: String) -> Result<OfflineNote, String> {
    let path = notes_file_path(&app)?;
    notes::save_note(&path, &phrase, &note)
}

#[tauri::command]
fn delete_offline_note(app: tauri::AppHandle, id: String) -> Result<bool, String> {
    let path = notes_file_path(&app)?;
    notes::delete_note(&path, &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            list_offline_notes,
            save_offline_note,
            delete_offline_note,
        ])
        .run(tauri::generate_context!())
        .expect("error while running English Path Tauri application");
}
