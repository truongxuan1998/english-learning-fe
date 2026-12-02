import { useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, authApi } from '../services/api';
import type { CEFRLevel } from '../types/api';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function AuthPage() {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode: AuthMode =
    location.pathname === '/register'
      ? 'register'
      : location.pathname === '/forgot-password'
        ? 'forgot'
        : location.pathname === '/reset-password'
          ? 'reset'
          : 'login';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('A2');
  const [dailyGoal, setDailyGoal] = useState('15');
  const [resetToken, setResetToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [devToken, setDevToken] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg('');
    setInfoMsg('');
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const switchMode = (next: AuthMode) => {
    setErrorMsg('');
    setInfoMsg('');
    setDevToken('');
    if (next === 'login') navigate('/login');
    if (next === 'register') navigate('/register');
    if (next === 'forgot') navigate('/forgot-password');
    if (next === 'reset') navigate('/reset-password');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setDevToken('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/', { replace: true });
      } else if (mode === 'register') {
        await register({
          email,
          password,
          display_name: displayName,
          current_level: level,
          daily_goal_minutes: Number(dailyGoal) || 15,
        });
        navigate('/', { replace: true });
      } else if (mode === 'forgot') {
        const res = await authApi.forgotPassword(email);
        setInfoMsg(res.message);
        if (res.dev_reset_token) {
          setDevToken(res.dev_reset_token);
          setResetToken(res.dev_reset_token);
        }
      } else if (mode === 'reset') {
        const res = await authApi.resetPassword(resetToken, newPassword);
        setInfoMsg(res.message);
        setPassword('');
        setNewPassword('');
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const titles: Record<AuthMode, string> = {
    login: 'Đăng nhập',
    register: 'Tạo tài khoản học tiếng Anh',
    forgot: 'Quên mật khẩu',
    reset: 'Đặt lại mật khẩu mới',
  };

  return (
    <div className="el-auth-wrap">
      <div className="el-auth-card">
        <Card padding={6} elevation="low">
          <form className="el-stack-md" onSubmit={handleSubmit}>
            <div className="el-stack-sm">
              <Text type="display-3" weight="bold" as="h1">
                {titles[mode]}
              </Text>
              <Text type="supporting">
                Ôn luyện từ ngữ pháp nền tảng đến giao tiếp thực tế cùng AI.
              </Text>
            </div>

            {errorMsg && <Banner status="error" title={errorMsg} />}
            {infoMsg && <Banner status="success" title={infoMsg} />}
            {devToken && (
              <Banner
                status="info"
                title="Dev Reset Token (chỉ hiện ở local)"
                description={`Token: ${devToken}`}
                endContent={
                  <Button label="Dùng token này" size="sm" onClick={() => switchMode('reset')} />
                }
              />
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <TextInput
                type="email"
                label="Email"
                value={email}
                onChange={setEmail}
                placeholder="you@example.com"
                isRequired
                width="100%"
              />
            )}

            {(mode === 'login' || mode === 'register') && (
              <TextInput
                type="password"
                label="Mật khẩu"
                value={password}
                onChange={setPassword}
                placeholder="Tối thiểu 8 ký tự"
                isRequired
                width="100%"
              />
            )}

            {mode === 'register' && (
              <>
                <TextInput
                  label="Tên hiển thị"
                  value={displayName}
                  onChange={setDisplayName}
                  placeholder="Ví dụ: Xuân"
                  width="100%"
                />
                <div className="el-row-wrap">
                  <div className="el-field" style={{ flex: 1 }}>
                    <Text type="label" as="label" weight="medium">
                      Trình độ hiện tại
                    </Text>
                    <select
                      className="el-select"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as CEFRLevel)}
                    >
                      {CEFR_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <TextInput
                      label="Mục tiêu phút/ngày"
                      value={dailyGoal}
                      onChange={setDailyGoal}
                      placeholder="15"
                      width="100%"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === 'reset' && (
              <>
                <TextInput
                  label="Mã xác nhận (Reset Token)"
                  value={resetToken}
                  onChange={setResetToken}
                  isRequired
                  width="100%"
                />
                <TextInput
                  type="password"
                  label="Mật khẩu mới"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="Tối thiểu 8 ký tự"
                  isRequired
                  width="100%"
                />
              </>
            )}

            <Button
              type="submit"
              variant="primary"
              width="100%"
              isLoading={submitting}
              label={
                mode === 'login'
                  ? 'Đăng nhập'
                  : mode === 'register'
                    ? 'Đăng ký tài khoản'
                    : mode === 'forgot'
                      ? 'Gửi yêu cầu đặt lại mật khẩu'
                      : 'Xác nhận đổi mật khẩu'
              }
            />

            <div className="el-row-between">
              {mode !== 'login' ? (
                <Button label="Quay lại đăng nhập" variant="ghost" size="sm" onClick={() => switchMode('login')} />
              ) : (
                <Button label="Quên mật khẩu?" variant="ghost" size="sm" onClick={() => switchMode('forgot')} />
              )}

              {mode !== 'register' && (
                <Button label="Chưa có tài khoản? Đăng ký" variant="ghost" size="sm" onClick={() => switchMode('register')} />
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
