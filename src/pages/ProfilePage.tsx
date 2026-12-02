import { useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, authApi } from '../services/api';
import type { CEFRLevel } from '../types/api';

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [level, setLevel] = useState<CEFRLevel>(user?.current_level ?? 'A2');
  const [dailyGoal, setDailyGoal] = useState(String(user?.daily_goal_minutes ?? 15));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  return (
    <div className="el-stack-lg" style={{ maxWidth: 560 }}>
      <div className="el-stack-sm">
        <Text type="display-3" weight="bold" as="h1">
          Hồ sơ & Mục tiêu học tập
        </Text>
        <Text type="supporting">Email tài khoản: {user?.email}</Text>
      </div>

      {error && <Banner status="error" title={error} />}
      {success && <Banner status="success" title={success} />}

      <Card padding={5}>
        <form className="el-stack-md" onSubmit={handleSave}>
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
        </form>
      </Card>
    </div>
  );
}
