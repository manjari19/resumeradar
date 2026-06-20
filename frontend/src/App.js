import React, { useState, useEffect } from 'react';
import { signOut } from '@aws-amplify/auth';
import './App.css';
import AuthWrapper, { useAuth } from './components/AuthWrapper';
import AnalysePage from './pages/AnalysePage';
import DashboardPage from './pages/DashboardPage';

function AppContent() {
  const user = useAuth();
  const [page, setPage] = useState('analyse');
  const [theme, setTheme] = useState(() => localStorage.getItem('rr-theme') || 'dark');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light');
    localStorage.setItem('rr-theme', theme);
  }, [theme]);

  const navigate = (p) => { setPage(p); setMenuOpen(false); };
  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  return (
    <div className="app">
      <nav className="navbar">
        <button className="navbar-brand" onClick={() => navigate('analyse')} aria-label="Home">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <span className="brand-dot" />
          ResumeRadar
        </button>

        <button
          className={`hamburger${menuOpen ? ' hamburger--open' : ''}`}
          onClick={() => setMenuOpen(m => !m)}
          aria-label="Toggle menu"
        >
          <span /><span /><span />
        </button>

        <div className={`navbar-controls${menuOpen ? ' navbar-controls--open' : ''}`}>
          <div className="navbar-links">
            <button className={`nav-btn${page === 'analyse' ? ' active' : ''}`} onClick={() => navigate('analyse')}>
              Analyse
            </button>
            <button className={`nav-btn${page === 'dashboard' ? ' active' : ''}`} onClick={() => navigate('dashboard')}>
              Dashboard
            </button>
          </div>

          <div className="nav-user">
            {user?.picture ? (
              <img
                src={user.picture}
                className="nav-avatar"
                alt=""
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="nav-avatar nav-avatar--fallback">
                {user?.name?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <span className="nav-name">{user?.name?.split(' ')[0] || ''}</span>
          </div>

          <div className="nav-actions">
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme" title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
            <button className="nav-signout" onClick={handleSignOut}>
              Sign out
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {page === 'analyse'
          ? <AnalysePage />
          : <DashboardPage onNavigate={navigate} />
        }
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthWrapper>
      <AppContent />
    </AuthWrapper>
  );
}
