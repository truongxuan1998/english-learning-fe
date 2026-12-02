import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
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

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function MonitorIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

export function AuthPage() {
  const { user, login, register } = useAuth();
  const { mode: themeMode, setMode: setThemeMode } = useThemeMode();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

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

  // Remove the single-use reset token from the address bar and browser history once it is in state.
  useEffect(() => {
    if (searchParams.has('token')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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

    if ((mode === 'login' || mode === 'register' || mode === 'forgot') && !email.trim()) {
      setErrorMsg('Vui lòng nhập email.');
      return;
    }
    if ((mode === 'login' || mode === 'register') && !password) {
      setErrorMsg('Vui lòng nhập mật khẩu.');
      return;
    }
    if (mode === 'reset' && (!resetToken.trim() || !newPassword)) {
      setErrorMsg('Vui lòng nhập đầy đủ mã xác nhận và mật khẩu mới.');
      return;
    }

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
    login: 'Chào mừng quay lại',
    register: 'Tạo tài khoản mới',
    forgot: 'Khôi phục mật khẩu',
    reset: 'Đặt mật khẩu mới',
  };

  const subtitles: Record<AuthMode, string> = {
    login: 'Tiếp tục chuỗi ngày học và lộ trình giao tiếp của bạn.',
    register: 'Thiết lập trình độ ban đầu để hệ thống gợi ý bài phù hợp.',
    forgot: 'Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.',
    reset: 'Dán mã xác nhận từ email và chọn mật khẩu mới.',
  };

  const themeOptions: { value: ThemeMode; title: string; icon: ReactNode }[] = [
    { value: 'light', title: 'Giao diện Sáng', icon: <SunIcon /> },
    { value: 'dark', title: 'Giao diện Tối', icon: <MoonIcon /> },
    { value: 'system', title: 'Tự động theo hệ thống', icon: <MonitorIcon /> },
  ];

  return (
    <div className="el-auth-shell">
      <aside className="el-auth-showcase" aria-label="Giới thiệu English Path">
        <div className="el-auth-header">
          <HStack gap={2} align="center">
            <Text type="large" weight="bold">
              English Path
            </Text>
            <span className="el-pill el-pill-blue">A1 → C1</span>
          </HStack>
          <span className="el-pill">Học cùng AI Tutor</span>
        </div>

        <div className="el-auth-preview-stack">
          <VStack gap={4}>
            <VStack gap={2}>
              <Text type="display-2" weight="bold" as="h2">
                Học chắc ngữ pháp, nói tự nhiên mỗi ngày.
              </Text>
              <Text color="secondary">
                Lộ trình liền mạch từ cấu trúc câu, thẻ từ vựng SRS đến thực hành hội thoại cùng AI Tutor.
              </Text>
            </VStack>

            <div className="el-auth-preview-card">
              <VStack gap={3}>
                <HStack justify="between" align="center">
                  <Text type="label" weight="semibold">
                    Chặng 1 • Nền tảng giao tiếp A2
                  </Text>
                  <span className="el-pill el-pill-green">Streak 7 ngày</span>
                </HStack>
                <ProgressBar label="Tiến độ minh họa" isLabelHidden value={67} max={100} variant="success" />
                <HStack gap={2} wrap="wrap">
                  <span className="el-pill">Present Simple ✓</span>
                  <span className="el-pill">SRS 18 từ ✓</span>
                  <span className="el-pill el-pill-blue">Đang học: Coffee Shop AI</span>
                </HStack>
              </VStack>
            </div>

            <div className="el-auth-preview-card">
              <VStack gap={2}>
                <HStack justify="between" align="center">
                  <Text type="label" weight="semibold">
                    AI Tutor sửa câu tức thì
                  </Text>
                  <span className="el-pill el-pill-indigo">Roleplay</span>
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
        <div className="el-auth-header-right">
          <div className="el-auth-mobile-brand">
            <Text type="large" weight="bold">
              English Path
            </Text>
          </div>
          <div className="el-theme-switch" role="group" aria-label="Chọn giao diện sáng tối">
            {themeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                title={opt.title}
                aria-label={opt.title}
                aria-pressed={themeMode === opt.value}
                className={`el-theme-btn${themeMode === opt.value ? ' is-active' : ''}`}
                onClick={() => setThemeMode(opt.value)}
              >
                {opt.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="el-auth-form-center">
          <div className="el-auth-card">
            <Card padding={6} elevation="low">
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
                      title="Mã đặt lại mật khẩu (Local)"
                      description={`Token: ${devToken}`}
                      endContent={<Button label="Dùng mã này" size="sm" onClick={() => switchMode('reset')} />}
                    />
                  )}

                  {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
                    <VStack gap={1}>
                      <div className="el-label-row">
                        <Text type="label" weight="medium">
                          Email
                          <span className="el-required-mark" aria-hidden="true">
                            *
                          </span>
                        </Text>
                      </div>
                      <TextInput
                        type="email"
                        label="Email"
                        isLabelHidden
                        value={email}
                        onChange={setEmail}
                        placeholder="you@example.com"
                        autoComplete="email"
                        hasAutoFocus
                        width="100%"
                      />
                    </VStack>
                  )}

                  {(mode === 'login' || mode === 'register') && (
                    <VStack gap={1}>
                      <div className="el-label-row">
                        <Text type="label" weight="medium">
                          Mật khẩu
                          <span className="el-required-mark" aria-hidden="true">
                            *
                          </span>
                        </Text>
                        {mode === 'login' && (
                          <button
                            type="button"
                            className="el-inline-link"
                            onClick={() => switchMode('forgot')}
                          >
                            Quên mật khẩu?
                          </button>
                        )}
                      </div>
                      <div className="el-password-wrap">
                        <TextInput
                          type={showPassword ? 'text' : 'password'}
                          label="Mật khẩu"
                          isLabelHidden
                          value={password}
                          onChange={setPassword}
                          placeholder="Tối thiểu 8 ký tự"
                          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                          status={
                            mode === 'register' && password.length > 0 && password.length < 8
                              ? { type: 'warning', message: 'Mật khẩu cần ít nhất 8 ký tự' }
                              : undefined
                          }
                          width="100%"
                        />
                        <button
                          type="button"
                          className="el-password-toggle"
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          <EyeIcon open={showPassword} />
                        </button>
                      </div>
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
                      <VStack gap={1}>
                        <div className="el-label-row">
                          <Text type="label" weight="medium">
                            Mã xác nhận
                            <span className="el-required-mark" aria-hidden="true">
                              *
                            </span>
                          </Text>
                        </div>
                        <TextInput
                          label="Mã xác nhận"
                          isLabelHidden
                          value={resetToken}
                          onChange={setResetToken}
                          placeholder="Dán mã xác nhận từ email"
                          width="100%"
                        />
                      </VStack>
                      <VStack gap={1}>
                        <div className="el-label-row">
                          <Text type="label" weight="medium">
                            Mật khẩu mới
                            <span className="el-required-mark" aria-hidden="true">
                              *
                            </span>
                          </Text>
                        </div>
                        <div className="el-password-wrap">
                          <TextInput
                            type={showPassword ? 'text' : 'password'}
                            label="Mật khẩu mới"
                            isLabelHidden
                            value={newPassword}
                            onChange={setNewPassword}
                            placeholder="Tối thiểu 8 ký tự"
                            autoComplete="new-password"
                            width="100%"
                          />
                          <button
                            type="button"
                            className="el-password-toggle"
                            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            onClick={() => setShowPassword((v) => !v)}
                          >
                            <EyeIcon open={showPassword} />
                          </button>
                        </div>
                      </VStack>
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

                  <HStack justify="center" align="center" wrap="wrap" gap={2}>
                    {mode === 'login' ? (
                      <Button
                        label="Chưa có tài khoản? Đăng ký ngay"
                        variant="ghost"
                        size="sm"
                        onClick={() => switchMode('register')}
                      />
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
          <Text type="supporting">Bảo mật tài khoản • Đồng bộ tiến độ đa thiết bị</Text>
        </HStack>
      </section>
    </div>
  );
}
