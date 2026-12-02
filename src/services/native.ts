import { invoke } from '@tauri-apps/api/core';

export interface PlatformInfo {
  os: string;
  arch: string;
  is_tauri: boolean;
}

export interface OfflineNote {
  id: string;
  phrase: string;
  note: string;
  created_at: number;
}

const WEB_NOTES_KEY = 'el_offline_notes_v1';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getPlatformInfo(): Promise<PlatformInfo> {
  if (isTauriRuntime()) {
    return invoke<PlatformInfo>('get_platform_info');
  }
  return {
    os: 'web',
    arch: 'browser',
    is_tauri: false,
  };
}

function readWebNotes(): OfflineNote[] {
  try {
    const raw = localStorage.getItem(WEB_NOTES_KEY);
    return raw ? (JSON.parse(raw) as OfflineNote[]) : [];
  } catch {
    return [];
  }
}

export async function listOfflineNotes(): Promise<OfflineNote[]> {
  if (isTauriRuntime()) {
    return invoke<OfflineNote[]>('list_offline_notes');
  }
  return readWebNotes();
}

export async function saveOfflineNote(phrase: string, note: string): Promise<OfflineNote> {
  if (isTauriRuntime()) {
    return invoke<OfflineNote>('save_offline_note', { phrase, note });
  }
  const cleanPhrase = phrase.trim();
  if (!cleanPhrase) {
    throw new Error('phrase is required');
  }
  const current = readWebNotes();
  const created: OfflineNote = {
    id: `web-${Date.now()}`,
    phrase: cleanPhrase,
    note: note.trim(),
    created_at: Math.floor(Date.now() / 1000),
  };
  localStorage.setItem(WEB_NOTES_KEY, JSON.stringify([created, ...current]));
  return created;
}

export async function deleteOfflineNote(id: string): Promise<boolean> {
  if (isTauriRuntime()) {
    return invoke<boolean>('delete_offline_note', { id });
  }
  const current = readWebNotes();
  const next = current.filter((item) => item.id !== id);
  localStorage.setItem(WEB_NOTES_KEY, JSON.stringify(next));
  return next.length !== current.length;
}
