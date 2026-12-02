import { useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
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
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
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
      setIsConfirmOpen(false);
      logout();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể đăng xuất khỏi mọi thiết bị');
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Text type="display-3" weight="bold" as="h1">
          Hồ sơ & Mục tiêu học tập
        </Text>
        <Text type="supporting">Email tài khoản: {user?.email}</Text>
      </VStack>

      {error && <Banner status="error" title={error} />}
      {success && <Banner status="success" title={success} />}

      <VStack className="el-grid-two" gap={5}>
        <VStack gap={5}>
          <Card padding={5}>
            <form onSubmit={handleSave}>
              <VStack gap={4}>
                <Text type="large" weight="semibold" as="h2">
                  Thiết lập cá nhân
                </Text>
                <TextInput label="Tên hiển thị" value={displayName} onChange={setDisplayName} isRequired width="100%" />
                <Selector
                  label="Trình độ hiện tại"
                  options={LEVELS.map((lv) => ({ value: lv, label: lv }))}
                  value={level}
                  onChange={(val) => setLevel((val ?? 'A2') as CEFRLevel)}
                  width="100%"
                />
                <TextInput label="Mục tiêu học mỗi ngày (phút)" value={dailyGoal} onChange={setDailyGoal} width="100%" />
                <Button type="submit" label="Lưu thay đổi" variant="primary" isLoading={saving} />
              </VStack>
            </form>
          </Card>

          <Card padding={5}>
            <VStack gap={3}>
              <Text type="large" weight="semibold" as="h2">
                Bảo mật
              </Text>
              <Text type="supporting">Đăng xuất khỏi tất cả trình duyệt và thiết bị đang đăng nhập.</Text>
              <Button
                type="button"
                label="Đăng xuất khỏi mọi thiết bị"
                variant="secondary"
                onClick={() => setIsConfirmOpen(true)}
              />
            </VStack>
          </Card>
        </VStack>

        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={2}>
              <Text type="large" weight="semibold" as="h2">
                Sổ tay mẫu câu Offline
              </Text>
              <Text type="supporting">
                {platform?.is_tauri
                  ? 'Lưu trên máy này, dùng được cả khi mất mạng.'
                  : 'Lưu trên trình duyệt này, không đồng bộ sang thiết bị khác.'}
              </Text>
            </VStack>

            <form onSubmit={handleAddNote}>
              <VStack gap={3}>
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
              </VStack>
            </form>

            {notes.length > 0 && (
              <List hasDividers>
                {notes.map((n) => (
                  <ListItem
                    key={n.id}
                    label={n.phrase}
                    description={n.note || undefined}
                    endContent={<Button label="Xóa" size="sm" variant="ghost" onClick={() => handleDeleteNote(n.id)} />}
                  />
                ))}
              </List>
            )}
          </VStack>
        </Card>
      </VStack>

      <Dialog isOpen={isConfirmOpen} onOpenChange={setIsConfirmOpen} width={420} padding={5} purpose="form">
        <VStack gap={4}>
          <VStack gap={2}>
            <Text type="large" weight="semibold" as="h2">
              Đăng xuất khỏi mọi thiết bị?
            </Text>
            <Text type="supporting">
              Bạn sẽ phải đăng nhập lại trên tất cả trình duyệt và thiết bị, kể cả thiết bị này.
            </Text>
          </VStack>
          <HStack gap={2} justify="end">
            <Button label="Hủy" variant="ghost" onClick={() => setIsConfirmOpen(false)} />
            <Button label="Đăng xuất tất cả" variant="destructive" isLoading={loggingOutAll} onClick={handleLogoutAll} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}
