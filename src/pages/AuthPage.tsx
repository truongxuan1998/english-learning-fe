import { useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useThemeMode, type ThemeMode } from '../contexts/ThemeContext';
import { ApiError, authApi } from '../services/api';
import type { CEFRLevel } from '../types/api';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function AuthPage() {
  const { user, login, register } = useAuth();
  const { mode: themeMode, setMode: setThemeMode } = useThemeMode();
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
  const [showPassword, setShowPassword] = useState(false);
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
    register: 'Tạo tài khoản',
    forgot: 'Khôi phục mật khẩu',
    reset: 'Đặt mật khẩu mới',
  };

  const subtitles: Record<AuthMode, string> = {
    login: 'Tiếp tục chuỗi ngày học và lộ trình giao tiếp của bạn.',
    register: 'Thiết lập trình độ ban đầu để hệ thống gợi ý bài phù hợp.',
    forgot: 'Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.',
    reset: 'Dán mã xác nhận từ email và chọn mật khẩu mới.',
  };

  return (
    <div className="el-auth-shell">
      <aside className="el-auth-showcase" aria-label="Giới thiệu English Path">
        <HStack justify="between" align="center">
          <HStack gap={2} align="center">
            <Text type="large" weight="bold">
              English Path
            </Text>
            <Badge variant="info" label="A1 → C1" />
          </HStack>
          <Badge variant="neutral" label="Go Fiber + React 19" />
        </HStack>

        <div className="el-auth-preview-stack">
          <VStack gap={5}>
            <VStack gap={2}>
              <Text type="display-1" weight="bold" as="h2">
                Học chắc ngữ pháp, nói tự nhiên mỗi ngày.
              </Text>
              <Text type="large" color="secondary">
                Lộ trình liền mạch từ cấu trúc câu, thẻ từ vựng SRS đến thực hành hội thoại cùng AI Tutor.
              </Text>
            </VStack>

            <div className="el-auth-preview-card">
              <VStack gap={3}>
                <HStack justify="between" align="center">
                  <Text type="label" weight="semibold">
                    Chặng 1 • Nền tảng giao tiếp A2
                  </Text>
                  <Badge variant="success" label="Streak 7 ngày" />
                </HStack>
                <ProgressBar label="Tiến độ minh họa" isLabelHidden value={67} max={100} variant="success" />
                <HStack gap={2} wrap="wrap">
                  <Badge variant="neutral" label="Present Simple ✓" />
                  <Badge variant="neutral" label="SRS 18 từ ✓" />
                  <Badge variant="info" label="Đang học: Coffee Shop AI" />
                </HStack>
              </VStack>
            </div>

            <div className="el-auth-preview-card">
              <VStack gap={2}>
                <HStack justify="between" align="center">
                  <Text type="label" weight="semibold">
                    AI Tutor sửa câu tức thì
                  </Text>
                  <Badge variant="info" label="Roleplay" />
                </HStack>
                <Text type="supporting">Bạn: &ldquo;I am agree with your idea.&rdquo;</Text>
                <Text weight="medium">
                  Gợi ý sửa: &ldquo;I agree with your idea.&rdquo; — &lsquo;agree&rsquo; là động từ thường, không đi kèm &lsquo;am&rsquo;.
                </Text>
              </VStack>
            </div>
          </VStack>
        </div>

        <Text type="supporting">Ôn luyện cá nhân • Lưu tiến độ theo múi giờ Việt Nam</Text>
      </aside>

      <section className="el-auth-form-pane">
        <HStack justify="between" align="center" wrap="wrap" gap={2}>
          <Text type="large" weight="bold">
            English Path
          </Text>
          <SegmentedControl
            label="Chế độ màu"
            size="sm"
            value={themeMode}
            onChange={(val) => setThemeMode(val as ThemeMode)}
          >
            <SegmentedControlItem value="light" label="Sáng" />
            <SegmentedControlItem value="dark" label="Tối" />
            <SegmentedControlItem value="system" label="Auto" />
          </SegmentedControl>
        </HStack>

        <div className="el-auth-form-center">
          <div className="el-auth-card">
            <Card padding={6} elevation="med">
              <form onSubmit={handleSubmit}>
                <VStack gap={4}>
                  <VStack gap={1}>
                    <Text type="display-3" weight="bold" as="h1">
                      {titles[mode]}
                    </Text>
                    <Text type="supporting">{subtitles[mode]}</Text>
                  </VStack>

                  {(mode === 'login' || mode === 'register') && (
                    <SegmentedControl
                      label="Chọn chế độ tài khoản"
                      layout="fill"
                      value={mode}
                      onChange={(val) => switchMode(val as AuthMode)}
                    >
                      <SegmentedControlItem value="login" label="Đăng nhập" />
                      <SegmentedControlItem value="register" label="Đăng ký" />
                    </SegmentedControl>
                  )}

                  {errorMsg && <Banner status="error" title={errorMsg} />}
                  {infoMsg && <Banner status="success" title={infoMsg} />}
                  {devToken && (
                    <Banner
                      status="info"
                      title="Dev Reset Token (chỉ hiện ở local)"
                      description={`Token: ${devToken}`}
                      endContent={<Button label="Dùng token này" size="sm" onClick={() => switchMode('reset')} />}
                    />
                  )}

                  {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
                    <TextInput
                      type="email"
                      label="Email"
                      value={email}
                      onChange={setEmail}
                      placeholder="you@example.com"
                      autoComplete="email"
                      hasAutoFocus
                      isRequired
                      width="100%"
                    />
                  )}

                  {(mode === 'login' || mode === 'register') && (
                    <VStack gap={1}>
                      <TextInput
                        type={showPassword ? 'text' : 'password'}
                        label="Mật khẩu"
                        value={password}
                        onChange={setPassword}
                        placeholder="Tối thiểu 8 ký tự"
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        status={
                          mode === 'register' && password.length > 0 && password.length < 8
                            ? { type: 'warning', message: 'Mật khẩu cần ít nhất 8 ký tự' }
                            : undefined
                        }
                        isRequired
                        width="100%"
                      />
                      <HStack justify="end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          onClick={() => setShowPassword((v) => !v)}
                        />
                      </HStack>
                    </VStack>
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
                      <HStack gap={3} wrap="wrap">
                        <VStack gap={1} style={{ flex: 1, minWidth: 140 }}>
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
                        </VStack>
                        <div style={{ flex: 1, minWidth: 140 }}>
                          <TextInput
                            label="Mục tiêu phút/ngày"
                            value={dailyGoal}
                            onChange={setDailyGoal}
                            placeholder="15"
                            width="100%"
                          />
                        </div>
                      </HStack>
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
                        type={showPassword ? 'text' : 'password'}
                        label="Mật khẩu mới"
                        value={newPassword}
                        onChange={setNewPassword}
                        placeholder="Tối thiểu 8 ký tự"
                        autoComplete="new-password"
                        isRequired
                        width="100%"
                      />
                    </>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    label={
                      mode === 'login'
                        ? 'Đăng nhập vào học'
                        : mode === 'register'
                          ? 'Tạo tài khoản và bắt đầu'
                          : mode === 'forgot'
                            ? 'Gửi yêu cầu đặt lại mật khẩu'
                            : 'Xác nhận đổi mật khẩu'
                    }
                  />

                  <HStack justify="between" align="center" wrap="wrap">
                    {mode === 'login' ? (
                      <>
                        <Button label="Quên mật khẩu?" variant="ghost" size="sm" onClick={() => switchMode('forgot')} />
                        <Button
                          label="Chưa có tài khoản? Đăng ký"
                          variant="ghost"
                          size="sm"
                          onClick={() => switchMode('register')}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          label="Đã có tài khoản? Đăng nhập"
                          variant="ghost"
                          size="sm"
                          onClick={() => switchMode('login')}
                        />
                        {mode === 'forgot' && (
                          <Button label="Đã có mã xác nhận?" variant="ghost" size="sm" onClick={() => switchMode('reset')} />
                        )}
                      </>
                    )}
                  </HStack>
                </VStack>
              </form>
            </Card>
          </div>
        </div>

        <HStack justify="center">
          <Text type="supporting">Bảo mật JWT • Dữ liệu học đồng bộ đa nền tảng</Text>
        </HStack>
      </section>
    </div>
  );
}
