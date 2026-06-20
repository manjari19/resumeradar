import React, { useState, useEffect, useRef } from 'react';
import { analyseResume } from '../api';
import FitScoreCircle from '../components/FitScoreCircle';
import SaveModal from '../components/SaveModal';
import ResumeUpload from '../components/ResumeUpload';
import './AnalysePage.css';

const LOADING_STEPS = [
  'Parsing resume…',
  'Reading job description…',
  'Running AI analysis…',
  'Building your report…',
];

/* ── Static SVG icons ── */
const IconLightning = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);

const IconCrosshair = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round">
    <circle cx="12" cy="12" r="10"/>
    <circle cx="12" cy="12" r="3"/>
    <line x1="12" y1="2" x2="12" y2="5"/>
    <line x1="12" y1="19" x2="12" y2="22"/>
    <line x1="2" y1="12" x2="5" y2="12"/>
    <line x1="19" y1="12" x2="22" y2="12"/>
  </svg>
);

const IconLightbulb = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <line x1="9" y1="18" x2="15" y2="18"/>
    <line x1="10" y1="22" x2="14" y2="22"/>
    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0018 8 6 6 0 006 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 018.91 14"/>
  </svg>
);

/* ── Animated score demo ── */
const DEMO_STATES = [
  { score: 88, color: '#4CAF50', label: 'Strong Match' },
  { score: 64, color: '#F5A623', label: 'Moderate Match' },
  { score: 41, color: '#E05252', label: 'Weak Match' },
];
const DEMO_R = 56;
const DEMO_CIRC = 2 * Math.PI * DEMO_R;

function ScoreDemo() {
  const [idx, setIdx] = useState(0);
  const [displayScore, setDisplayScore] = useState(DEMO_STATES[0].score);
  const [dashFill, setDashFill] = useState((DEMO_STATES[0].score / 100) * DEMO_CIRC);
  const [labelVisible, setLabelVisible] = useState(true);
  const fromRef = useRef(DEMO_STATES[0].score);
  const rafRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setIdx(i => (i + 1) % DEMO_STATES.length), 2500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const toScore = DEMO_STATES[idx].score;
    const fromScore = fromRef.current;
    const fromFill = (fromScore / 100) * DEMO_CIRC;
    const toFill = (toScore / 100) * DEMO_CIRC;
    const DURATION = 700;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setLabelVisible(false);
    const labelTimer = setTimeout(() => setLabelVisible(true), 200);

    let startTime = null;
    function tick(ts) {
      if (!startTime) startTime = ts;
      const p = Math.min((ts - startTime) / DURATION, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setDisplayScore(Math.round(fromScore + (toScore - fromScore) * ease));
      setDashFill(fromFill + (toFill - fromFill) * ease);
      if (p < 1) { rafRef.current = requestAnimationFrame(tick); }
      else { fromRef.current = toScore; }
    }
    rafRef.current = requestAnimationFrame(tick);

    return () => { cancelAnimationFrame(rafRef.current); clearTimeout(labelTimer); };
  }, [idx]);

  const current = DEMO_STATES[idx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '1.75rem 0 1rem' }}>
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="60" cy="60" r={DEMO_R} fill="none" stroke="#393E46" strokeWidth="8" />
          <circle
            cx="60" cy="60" r={DEMO_R} fill="none"
            stroke={current.color}
            strokeWidth="8"
            strokeDasharray={`${dashFill} ${DEMO_CIRC}`}
            strokeLinecap="round"
            style={{ transition: 'stroke 0.4s ease' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1px' }}>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: current.color, letterSpacing: '-2px', lineHeight: 1, transition: 'color 0.4s ease' }}>
            {displayScore}
          </span>
          <span style={{ fontSize: '0.6rem', color: '#948979', lineHeight: 1 }}>/100</span>
        </div>
      </div>
      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: current.color, opacity: labelVisible ? 1 : 0, transition: 'opacity 0.3s ease, color 0.4s ease', letterSpacing: '0.01em' }}>
        {current.label}
      </span>
    </div>
  );
}

function matchLevelColor(level) {
  const map = { Excellent: '#4ade80', Strong: '#60a5fa', Moderate: '#fbbf24', Weak: '#f87171' };
  return map[level] || '#948979';
}

function priorityColor(p) {
  return p === 'High' ? '#f87171' : p === 'Medium' ? '#fbbf24' : '#4ade80';
}

function scoreColor(s) {
  return s >= 75 ? '#4ade80' : s >= 60 ? '#fbbf24' : '#f87171';
}

function AnalysePage() {
  const [jd, setJd] = useState('');
  const [resumeBase64, setResumeBase64] = useState(null);
  const [resumeFileName, setResumeFileName] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [showSave, setShowSave] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const topRef = useRef(null);

  useEffect(() => {
    if (!loading) { setLoadingStep(0); return; }
    const timers = [3500, 7000, 11000].map((d, i) =>
      setTimeout(() => setLoadingStep(i + 1), d)
    );
    return () => timers.forEach(clearTimeout);
  }, [loading]);

  const handleResumeReady = (base64, name) => { setResumeBase64(base64); setResumeFileName(name); };

  const handleAnalyse = async () => {
    if (!jd.trim() || !resumeBase64) return;
    setLoading(true);
    setError(null);
    setResults(null);
    setSavedBanner(false);
    try {
      const data = await analyseResume(jd, resumeBase64);
      setResults(data.analysis);
      setRemaining(data.remainingAnalyses);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setJd('');
    setResumeBase64(null);
    setResumeFileName(null);
    setResults(null);
    setError(null);
    setSavedBanner(false);
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSaved = () => {
    setShowSave(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 4000);
  };

  const sorted = results?.suggestions
    ? [...results.suggestions].sort((a, b) => {
        const order = { High: 0, Medium: 1, Low: 2 };
        return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
      })
    : [];

  /* ── Shared form content ── */
  const formContent = (
    <>
      <label className="field-label">
        <span className="step-num">①</span> Upload Resume
      </label>
      <ResumeUpload fileName={resumeFileName} onReady={handleResumeReady} />

      <label className="field-label" style={{ marginTop: '1.25rem' }}>
        <span className="step-num">②</span> Paste Job Description
      </label>
      <textarea
        className="jd-area"
        value={jd}
        onChange={e => setJd(e.target.value)}
        placeholder="Paste the full job description here…"
        rows={9}
      />

      <div className="input-actions">
        <button
          className="analyse-btn"
          onClick={handleAnalyse}
          disabled={loading || !jd.trim() || !resumeBase64}
        >
          {loading ? 'Analysing…' : 'Analyse Resume'}
        </button>
        {remaining !== null && (
          <p className="remaining-note">{remaining} {remaining === 1 ? 'analysis' : 'analyses'} remaining today</p>
        )}
      </div>
    </>
  );

  return (
    <div className="analyse-page" ref={topRef}>

      {/* ── Landing: two-column layout ── */}
      {!loading && !results && (
        <div className="landing-grid">

          {/* Left column */}
          <div className="landing-left">
            <p className="hero-eyebrow">Resume Analysis Tool</p>
            <h1 className="hero-headline">Know your fit before you apply.</h1>
            <p className="hero-subtitle">
              Upload your resume, paste a job description, and get an instant breakdown of your strengths, gaps, and keyword matches.
            </p>

            {/* Stat blocks */}
            <div className="stat-row">
              <div className="stat-block">
                <div className="stat-icon"><IconLightning /></div>
                <span className="stat-val">&lt; 30s</span>
                <span className="stat-label">Fast results</span>
                <span className="stat-desc">From upload to analysis in seconds</span>
              </div>
              <div className="stat-divider" />
              <div className="stat-block">
                <div className="stat-icon"><IconCrosshair /></div>
                <span className="stat-val">100%</span>
                <span className="stat-label">Keyword matched</span>
                <span className="stat-desc">See every gap and match</span>
              </div>
              <div className="stat-divider" />
              <div className="stat-block">
                <div className="stat-icon"><IconLightbulb /></div>
                <span className="stat-val">Tailored</span>
                <span className="stat-label">Project suggestions</span>
                <span className="stat-desc">Built for your exact role</span>
              </div>
            </div>

            <ScoreDemo />
          </div>

          {/* Right column — form */}
          <div className="input-card">
            {formContent}
          </div>
        </div>
      )}

      {/* ── Compact form when loading or results visible ── */}
      {(loading || results) && (
        <div className="input-card input-card--compact">
          {formContent}
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div className="loading-state">
          <div className="loading-steps">
            {LOADING_STEPS.map((step, i) => {
              const state = i < loadingStep ? 'done' : i === loadingStep ? 'active' : 'pending';
              return (
                <div key={i} className={`loading-step loading-step--${state}`}>
                  <span className="step-icon">
                    {state === 'done' ? (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : state === 'active' ? <span className="step-pulse" /> : ''}
                  </span>
                  <span>{step}</span>
                </div>
              );
            })}
          </div>
          <div className="loading-bar">
            <div className="loading-bar-fill" style={{ width: `${((loadingStep + 1) / LOADING_STEPS.length) * 100}%` }} />
          </div>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      {savedBanner && (
        <div className="success-banner">Application saved to your dashboard</div>
      )}

      {results && (
        <>
          {/* Slim sticky bar */}
          <div className="results-sticky">
            <span className="sticky-score" style={{ color: scoreColor(results.fit_score) }}>
              {results.fit_score}<span className="sticky-denom">/100</span>
            </span>
            <span
              className="match-badge"
              style={{
                color: matchLevelColor(results.match_level),
                background: matchLevelColor(results.match_level) + '18',
                borderColor: matchLevelColor(results.match_level) + '55',
              }}
            >
              {results.match_level} Match
            </span>
          </div>

          <div className="results-wrap">
            {/* Hero card */}
            <div className="hero-card">
              <FitScoreCircle score={results.fit_score} />
              <div className="hero-right">
                <span
                  className="match-badge"
                  style={{
                    color: matchLevelColor(results.match_level),
                    background: matchLevelColor(results.match_level) + '18',
                    borderColor: matchLevelColor(results.match_level) + '55',
                  }}
                >
                  {results.match_level} Match
                </span>
                <p className="summary">{results.summary}</p>
              </div>
            </div>

            <section className="result-section">
              <h2>Strengths</h2>
              <div className="cards-grid">
                {results.strengths.map((s, i) => (
                  <div className="card card-strength" key={i}>
                    <div className="card-cat">{s.category}</div>
                    <div className="card-body">{s.evidence}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="result-section">
              <h2>Gaps &amp; Weaknesses</h2>
              <div className="cards-grid">
                {results.weaknesses.map((w, i) => (
                  <div className="card card-weak" key={i}>
                    <div className="card-cat">{w.category}</div>
                    <div className="card-body">{w.gap}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="result-section">
              <h2>Suggestions</h2>
              <div className="suggestions-list">
                {sorted.map((s, i) => (
                  <div className="suggestion-row" key={i}>
                    <span
                      className="priority-pill"
                      style={{
                        color: priorityColor(s.priority),
                        background: priorityColor(s.priority) + '18',
                        borderColor: priorityColor(s.priority) + '55',
                      }}
                    >
                      {s.priority}
                    </span>
                    <div className="suggestion-text">
                      <div className="suggestion-rec">{s.recommendation}</div>
                      <div className="suggestion-why">{s.reason}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="result-section">
              <h2>Keyword Analysis</h2>
              <div className="kw-grid">
                <div>
                  <div className="kw-label kw-matched">Matched Keywords</div>
                  <div className="pill-group">
                    {results.keyword_analysis.matched_keywords.map((kw, i) => (
                      <span className="pill pill-green" key={i}>{kw}</span>
                    ))}
                    {results.keyword_analysis.matched_keywords.length === 0 && <span className="pill-empty">None found</span>}
                  </div>
                </div>
                <div>
                  <div className="kw-label kw-missing">Missing Keywords</div>
                  <div className="pill-group">
                    {results.keyword_analysis.missing_keywords.map((kw, i) => (
                      <span className="pill pill-red" key={i}>{kw}</span>
                    ))}
                    {results.keyword_analysis.missing_keywords.length === 0 && <span className="pill-empty">None missing</span>}
                  </div>
                </div>
              </div>
            </section>

            <section className="result-section">
              <h2>Suggested Project</h2>
              <div className="project-card">
                <div className="project-title">{results.suggested_project.title}</div>
                <p className="project-desc">{results.suggested_project.description}</p>
                <div className="project-footer">
                  <div className="pill-group">
                    {results.suggested_project.technologies.map((t, i) => (
                      <span className="pill pill-accent" key={i}>{t}</span>
                    ))}
                  </div>
                  <span className="project-time">{results.suggested_project.estimated_time}</span>
                </div>
              </div>
            </section>

            <div className="save-strip">
              <p className="save-hint">Happy with the results? Save this to your dashboard.</p>
              <button className="save-btn" onClick={() => setShowSave(true)}>
                Save Application
              </button>
            </div>
          </div>

          {/* Floating reset */}
          <button className="float-reset" onClick={handleReset} title="Start a new analysis">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M1 4v6h6"/><path d="M23 20v-6h-6"/>
              <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 0 1 3.51 15"/>
            </svg>
            New Analysis
          </button>
        </>
      )}

      {showSave && (
        <SaveModal analysis={results} onClose={() => setShowSave(false)} onSaved={handleSaved} />
      )}
    </div>
  );
}

export default AnalysePage;
