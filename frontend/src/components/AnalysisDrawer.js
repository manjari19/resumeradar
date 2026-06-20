import React from 'react';
import FitScoreCircle from './FitScoreCircle';
import './AnalysisDrawer.css';

function matchLevelColor(level) {
  const map = { Excellent: '#4ade80', Strong: '#60a5fa', Moderate: '#fbbf24', Weak: '#f87171' };
  return map[level] || '#948979';
}

function priorityColor(p) {
  return p === 'High' ? '#f87171' : p === 'Medium' ? '#fbbf24' : '#4ade80';
}

function AnalysisDrawer({ app, onClose }) {
  const a = app.analysisData || app.analysisResult;
  const scoreSize = typeof window !== 'undefined' && window.innerWidth <= 640 ? 100 : 152;

  const sorted = a?.suggestions
    ? [...a.suggestions].sort((x, y) => {
        const order = { High: 0, Medium: 1, Low: 2 };
        return (order[x.priority] ?? 3) - (order[y.priority] ?? 3);
      })
    : [];

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-header">
          <div className="drawer-title-block">
            <h2 className="drawer-company">{app.company}</h2>
            <p className="drawer-role">{app.role}</p>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {!a ? (
          <div className="drawer-empty">No analysis data saved for this application.</div>
        ) : (
          <div className="drawer-body">
            {/* Hero */}
            <div className="drawer-hero">
              <div className="drawer-score-wrap">
                <FitScoreCircle score={a.fit_score} size={scoreSize} />
              </div>
              <div className="drawer-hero-right">
                <span
                  className="match-badge"
                  style={{
                    color: matchLevelColor(a.match_level),
                    background: matchLevelColor(a.match_level) + '18',
                    borderColor: matchLevelColor(a.match_level) + '55',
                  }}
                >
                  {a.match_level} Match
                </span>
                <p className="summary">{a.summary}</p>
              </div>
            </div>

            {/* Strengths */}
            <section className="drawer-section">
              <h3>Strengths</h3>
              <div className="cards-grid">
                {a.strengths.map((s, i) => (
                  <div className="card card-strength" key={i}>
                    <div className="card-cat">{s.category}</div>
                    <div className="card-body">{s.evidence}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Weaknesses */}
            <section className="drawer-section">
              <h3>Gaps &amp; Weaknesses</h3>
              <div className="cards-grid">
                {a.weaknesses.map((w, i) => (
                  <div className="card card-weak" key={i}>
                    <div className="card-cat">{w.category}</div>
                    <div className="card-body">{w.gap}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Suggestions */}
            <section className="drawer-section">
              <h3>Suggestions</h3>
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

            {/* Keywords */}
            <section className="drawer-section">
              <h3>Keyword Analysis</h3>
              <div className="kw-grid">
                <div>
                  <div className="kw-label kw-matched">Matched</div>
                  <div className="pill-group">
                    {a.keyword_analysis.matched_keywords.map((kw, i) => (
                      <span className="pill pill-green" key={i}>{kw}</span>
                    ))}
                    {a.keyword_analysis.matched_keywords.length === 0 && <span className="pill-empty">None</span>}
                  </div>
                </div>
                <div>
                  <div className="kw-label kw-missing">Missing</div>
                  <div className="pill-group">
                    {a.keyword_analysis.missing_keywords.map((kw, i) => (
                      <span className="pill pill-red" key={i}>{kw}</span>
                    ))}
                    {a.keyword_analysis.missing_keywords.length === 0 && <span className="pill-empty">None</span>}
                  </div>
                </div>
              </div>
            </section>

            {/* Suggested project */}
            {a.suggested_project && (
              <section className="drawer-section">
                <h3>Suggested Project</h3>
                <div className="project-card">
                  <div className="project-title">{a.suggested_project.title}</div>
                  <p className="project-desc">{a.suggested_project.description}</p>
                  <div className="project-footer">
                    <div className="pill-group">
                      {a.suggested_project.technologies.map((t, i) => (
                        <span className="pill pill-accent" key={i}>{t}</span>
                      ))}
                    </div>
                    <span className="project-time">⏱ {a.suggested_project.estimated_time}</span>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default AnalysisDrawer;
