import { useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, authApi } from '../services/api';
import {
  deleteOfflineNote,
  getPlatformInfo,
  listOfflineNotes,
  saveOfflineNote,
  type OfflineNote,
  type PlatformInfo,
} from '../services/native';
import type { CEFRLevel } from '../types/api';

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function ProfilePage() {
  const { user, refreshMe, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [level, setLevel] = useState<CEFRLevel>(user?.current_level ?? 'A2');
  const [dailyGoal, setDailyGoal] = useState(String(user?.daily_goal_minutes ?? 15));
  const [saving, setSaving] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [notes, setNotes] = useState<OfflineNote[]>([]);
  const [phrase, setPhrase] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    void getPlatformInfo().then(setPlatform);
    void listOfflineNotes().then(setNotes);
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await authApi.updateMe({
        display_name: displayName,
        current_level: level,
        daily_goal_minutes: Number(dailyGoal) || 15,
      });
      await refreshMe();
      setSuccess('Đã cập nhật hồ sơ học tập.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!phrase.trim()) return;
    setSavingNote(true);
    setError('');
    try {
      const created = await saveOfflineNote(phrase, noteText);
      setNotes((prev) => [created, ...prev]);
      setPhrase('');
      setNoteText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được ghi chú offline');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    await deleteOfflineNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    setError('');
    try {
      await authApi.logoutAll();
      logout();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể đăng xuất khỏi mọi thiết bị');
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="el-stack-lg">
      <div className="el-row-between">
        <div className="el-stack-sm">
          <Text type="display-3" weight="bold" as="h1">
            Hồ sơ & Mục tiêu học tập
          </Text>
          <Text type="supporting">Email tài khoản: {user?.email}</Text>
        </div>
        {platform && (
          <Badge
            variant={platform.is_tauri ? 'success' : 'neutral'}
            label={platform.is_tauri ? `Tauri Rust (${platform.os}/${platform.arch})` : 'Web Browser Mode'}
          />
        )}
      </div>

      {error && <Banner status="error" title={error} />}
      {success && <Banner status="success" title={success} />}

      <div className="el-grid-two">
        <Card padding={5}>
          <form className="el-stack-md" onSubmit={handleSave}>
            <Text type="large" weight="semibold" as="h2">
              Thiết lập cá nhân
            </Text>
            <TextInput label="Tên hiển thị" value={displayName} onChange={setDisplayName} isRequired width="100%" />
            <div className="el-field">
              <Text type="label" as="label" weight="medium">
                Trình độ hiện tại
              </Text>
              <select className="el-select" value={level} onChange={(e) => setLevel(e.target.value as CEFRLevel)}>
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <TextInput label="Mục tiêu học mỗi ngày (phút)" value={dailyGoal} onChange={setDailyGoal} width="100%" />
            <Button type="submit" label="Lưu thay đổi" variant="primary" isLoading={saving} />
            <Button
              type="button"
              label="Đăng xuất khỏi mọi thiết bị"
              variant="secondary"
              isLoading={loggingOutAll}
              onClick={handleLogoutAll}
            />
          </form>
        </Card>

        <Card padding={5}>
          <div className="el-stack-md">
            <div className="el-stack-sm">
              <Text type="large" weight="semibold" as="h2">
                Sổ tay mẫu câu Offline
              </Text>
              <Text type="supporting">
                {platform?.is_tauri
                  ? 'Lưu trực tiếp vào ổ đĩa bằng Rust (hoạt động cả khi mất mạng).'
                  : 'Đang chạy trên trình duyệt (lưu localStorage; khi đóng gói Tauri sẽ lưu file native qua Rust).'}
              </Text>
            </div>

            <form className="el-stack-sm" onSubmit={handleAddNote}>
              <TextInput
                label="Mẫu câu / Cụm từ"
                value={phrase}
                onChange={setPhrase}
                placeholder="Ví dụ: break the ice"
                isRequired
                width="100%"
              />
              <TextInput
                label="Ghi chú cách dùng"
                value={noteText}
                onChange={setNoteText}
                placeholder="Bắt chuyện tự nhiên trong cuộc họp"
                width="100%"
              />
              <Button type="submit" label="Lưu mẫu câu" variant="secondary" isLoading={savingNote} />
            </form>

            {notes.length > 0 && (
              <div className="el-stack-sm">
                {notes.map((n) => (
                  <Card key={n.id} padding={3} variant="muted">
                    <div className="el-row-between">
                      <div className="el-stack-sm">
                        <Text weight="semibold">{n.phrase}</Text>
                        {n.note && <Text type="supporting">{n.note}</Text>}
                      </div>
                      <Button label="Xóa" size="sm" variant="ghost" onClick={() => handleDeleteNote(n.id)} />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
