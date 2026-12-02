import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link as RouterLink } from 'react-router-dom';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeModeProvider, useThemeMode } from './contexts/ThemeContext';
import './styles/app.css';

function RouterLinkAdapter({ href, to, ...rest }: ComponentProps<typeof RouterLink> & { href?: string }) {
  return <RouterLink to={to ?? href ?? '/'} {...rest} />;
}

function ThemedRoot() {
  const { mode } = useThemeMode();
  return (
    <Theme theme={neutralTheme} mode={mode}>
      <BrowserRouter>
        <LinkProvider component={RouterLinkAdapter}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </LinkProvider>
      </BrowserRouter>
    </Theme>
  );
}

window.addEventListener('vite:preloadError', () => {
  // Chỉ reload 1 lần để tránh vòng lặp vô hạn
  if (!sessionStorage.getItem('el_chunk_reload')) {
    sessionStorage.setItem('el_chunk_reload', '1');
    window.location.reload();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeModeProvider>
      <ThemedRoot />
    </ThemeModeProvider>
  </StrictMode>,
);
