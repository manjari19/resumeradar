import React, { useState, useEffect } from 'react';
import { signInWithRedirect } from '@aws-amplify/auth';
import FitScoreCircle from '../components/FitScoreCircle';
import './LoginPage.css';

const DEMO_SCORES = [
  { score: 87, label: 'Strong Match' },
  { score: 63, label: 'Moderate Match' },
  { score: 38, label: 'Weak Match' },
];

function scoreColor(s) {
  if (s >= 75) return '#4ade80';
  if (s >= 60) return '#fbbf24';
  return '#f87171';
}

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="18" height="18" style={{ flexShrink: 0 }}>
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
    </svg>
  );
}

const FEATURES = [
  {
    label: 'Results in under 30 seconds',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    ),
  },
  {
    label: 'Keyword gap analysis',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
      </svg>
    ),
  },
  {
    label: 'Tailored project suggestions',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
        <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
      </svg>
    ),
  },
];

export default function LoginPage() {
  const [theme, setTheme] = useState(() => localStorage.getItem('rr-theme') || 'dark');
  const [demoIdx, setDemoIdx] = useState(0);

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light');
    localStorage.setItem('rr-theme', theme);
  }, [theme]);

  useEffect(() => {
    const t = setInterval(() => setDemoIdx(i => (i + 1) % DEMO_SCORES.length), 3500);
    return () => clearInterval(t);
  }, []);

  const demo = DEMO_SCORES[demoIdx];

  const handleGoogleSignIn = () => {
    signInWithRedirect({ provider: 'Google' });
  };

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <div className="login-page">
      {/* ── Left hero panel ── */}
      <div className="login-hero">
        <div className="login-hero-inner">
          <div className="login-glow-wrap">
            <h1 className="login-headline">
              Know your fit<br />before you apply.
            </h1>
          </div>
          <p className="login-subtitle">
            AI-powered resume analysis that shows your strengths, gaps, and exactly what to build next.
          </p>

          <ul className="login-features">
            {FEATURES.map(f => (
              <li key={f.label} className="login-feature-row">
                <span className="login-feature-icon">{f.icon}</span>
                <span className="login-feature-label">{f.label}</span>
              </li>
            ))}
          </ul>

          <div className="login-demo">
            <FitScoreCircle key={demoIdx} score={demo.score} size={110} />
            <div className="login-demo-meta">
              <span className="login-demo-label" style={{ color: scoreColor(demo.score) }}>
                {demo.label}
              </span>
              <span className="login-demo-sub">Live fit score preview</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right login panel ── */}
      <div className="login-panel">
        <div className="login-card">
          <div className="login-wordmark">ResumeRadar</div>
          <p className="login-welcome">Welcome back</p>

          <button className="google-btn" onClick={handleGoogleSignIn}>
            <GoogleLogo />
            Continue with Google
          </button>

          <p className="login-privacy">Your data is private and never shared</p>
        </div>

        <button className="login-theme-btn" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
