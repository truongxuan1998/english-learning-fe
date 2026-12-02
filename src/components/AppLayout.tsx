import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useThemeMode, type ThemeMode } from '../contexts/ThemeContext';

const navItems = [
  { to: '/', label: 'Tiến độ học' },
  { to: '/roadmap', label: 'Lộ trình' },
  { to: '/grammar', label: 'Ngữ pháp' },
  { to: '/vocab', label: 'Từ vựng SRS' },
  { to: '/speak', label: 'Giao tiếp AI' },
  { to: '/profile', label: 'Hồ sơ' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { mode, setMode } = useThemeMode();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="el-shell">
      <aside className="el-sidebar">
        <div>
          <div className="el-brand">
            <VStack gap={1}>
              <Text type="large" weight="bold">
                English Path
              </Text>
              <Text type="supporting">Ngữ pháp → Giao tiếp</Text>
            </VStack>
          </div>
          <nav className="el-nav" aria-label="Điều hướng chính">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `el-nav-link${isActive ? ' is-active' : ''}`}
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="el-sidebar-footer">
          <VStack gap={3}>
            <SegmentedControl
              label="Chế độ hiển thị"
              size="sm"
              layout="fill"
              value={mode}
              onChange={(val) => setMode(val as ThemeMode)}
            >
              <SegmentedControlItem value="light" label="Sáng" />
              <SegmentedControlItem value="dark" label="Tối" />
              <SegmentedControlItem value="system" label="Tự động" />
            </SegmentedControl>

            {user && (
              <HStack gap={2} align="center" justify="between">
                <HStack gap={2} align="center" style={{ minWidth: 0 }}>
                  <Avatar name={user.display_name} size="sm" tooltip={false} />
                  <VStack gap={0} style={{ minWidth: 0 }}>
                    <Text type="label" weight="semibold" maxLines={1}>
                      {user.display_name}
                    </Text>
                    <Text type="supporting" maxLines={1}>
                      {user.email}
                    </Text>
                  </VStack>
                </HStack>
                <Badge variant="info" label={user.current_level} />
              </HStack>
            )}

            <Button label="Đăng xuất" variant="secondary" size="sm" width="100%" onClick={handleLogout} />
          </VStack>
        </div>
      </aside>

      <div>
        <header className="el-mobile-bar">
          <HStack gap={2} align="center" justify="between">
            <Text type="large" weight="bold">
              English Path
            </Text>
            <HStack gap={2} align="center">
              <Button
                label={mode === 'dark' ? 'Sáng' : 'Tối'}
                variant="ghost"
                size="sm"
                onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
              />
              <Button label="Thoát" variant="ghost" size="sm" onClick={handleLogout} />
            </HStack>
          </HStack>
          <nav className="el-mobile-nav" aria-label="Điều hướng di động">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `el-nav-link${isActive ? ' is-active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="el-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
