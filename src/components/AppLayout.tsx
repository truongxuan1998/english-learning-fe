import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const handleLogout = () => {
    setIsMobileNavOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <AppShell
      height="fill"
      variant="surface"
      contentPadding={0}
      mobileNav={{
        isOpen: isMobileNavOpen,
        onOpenChange: setIsMobileNavOpen,
        breakpoint: 'md',
      }}
      sideNav={
        <SideNav
          header={<SideNavHeading heading="English Path" subheading="Ngữ pháp → Giao tiếp" headingHref="/" />}
          footer={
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
                  <HStack gap={2} align="center">
                    <Avatar name={user.display_name} size="sm" tooltip={false} />
                    <VStack gap={0}>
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
          }
        >
          <SideNavSection title="Điều hướng chính" isHeaderHidden>
            {navItems.map((item) => {
              const isSelected =
                item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <SideNavItem
                  key={item.to}
                  label={item.label}
                  href={item.to}
                  isSelected={isSelected}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.to);
                    setIsMobileNavOpen(false);
                  }}
                />
              );
            })}
          </SideNavSection>
        </SideNav>
      }
    >
      <Layout
        height="fill"
        contentWidth={1140}
        content={
          <LayoutContent padding={5}>
            <Outlet />
          </LayoutContent>
        }
      />
    </AppShell>
  );
}
