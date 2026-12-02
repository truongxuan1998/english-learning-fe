import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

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
            <Text type="large" weight="bold">
              English Path
            </Text>
            <Text type="supporting">Ngữ pháp → Giao tiếp</Text>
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
          {user && (
            <div className="el-row-between">
              <div className="el-stack-sm" style={{ minWidth: 0 }}>
                <Text type="label" weight="semibold" maxLines={1}>
                  {user.display_name}
                </Text>
                <Text type="supporting" maxLines={1}>
                  {user.email}
                </Text>
              </div>
              <Badge variant="info" label={user.current_level} />
            </div>
          )}
          <Button label="Đăng xuất" variant="secondary" size="sm" width="100%" onClick={handleLogout} />
        </div>
      </aside>

      <div>
        <header className="el-mobile-bar">
          <div className="el-row-wrap">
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
          </div>
          <Button label="Thoát" variant="ghost" size="sm" onClick={handleLogout} />
        </header>

        <main className="el-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
