import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { getHistory, deleteApplication, updateApplication } from '../api';
import EditModal from '../components/EditModal';
import AddApplicationModal from '../components/AddApplicationModal';
import AnalysisDrawer from '../components/AnalysisDrawer';
import './DashboardPage.css';

const STATUS_OPTIONS = ['Saved', 'Applied', 'Phone Screen', 'Interview', 'Offer', 'Rejected', 'Waiting', 'No Reply', 'Follow Up'];

function scoreColor(score) {
  if (score >= 75) return '#4ade80';
  if (score >= 60) return '#fbbf24';
  return '#f87171';
}

function formatSalary(salary, salaryType) {
  if (!salary) return null;
  const s = String(salary).trim();
  if (!s) return null;
  // Old embedded format: "89000/yr"
  const m = s.match(/^(.+)\/(yr|mo|hr)$/i);
  if (m) {
    const amount = m[1].startsWith('$') ? m[1] : `$${m[1]}`;
    return `${amount}/${m[2].toLowerCase()}`;
  }
  // New format: separate salaryType field
  const amount = s.startsWith('$') ? s : `$${s}`;
  if (!salaryType) return amount;
  const suffix = salaryType === 'Hourly' ? '/hr' : salaryType === 'Monthly' ? '/mo' : salaryType === 'Yearly' ? '/yr' : '';
  return `${amount}${suffix}`;
}

function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return isNaN(d) ? str : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusSlug(status) {
  return (status || 'applied').toLowerCase().replace(/\s+/g, '-');
}

function computeStats(apps) {
  const dates = apps
    .map(a => new Date(a.applicationDate || a.savedAt))
    .filter(d => !isNaN(d.getTime()))
    .sort((a, b) => a - b);
  const rangeMonths = dates.length >= 2
    ? Math.max(1, Math.round((dates[dates.length - 1] - dates[0]) / (1000 * 60 * 60 * 24 * 30.5)))
    : 0;
  const salaries = apps
    .map(a => a.salary).filter(Boolean)
    .map(s => ({ raw: s, num: parseFloat(s.replace(/[^0-9.]/g, '')) }))
    .filter(s => !isNaN(s.num) && s.num > 0);
  const maxSalary = salaries.length > 0
    ? salaries.reduce((max, s) => s.num > max.num ? s : max).raw
    : null;
  return { rangeMonths, maxSalary };
}

const STATUS_DOT = {
  'saved':        '#c4b5fd',
  'applied':      '#60a5fa',
  'phone-screen': '#fbbf24',
  'interview':    '#a78bfa',
  'offer':        '#4ade80',
  'rejected':     '#f87171',
  'waiting':      '#fb923c',
  'no-reply':     '#9ca3af',
  'follow-up':    '#2dd4bf',
};

/* ── Status popover (portal, fixed-position) ── */
function StatusPopover({ rect, current, onSelect, onClose }) {
  return ReactDOM.createPortal(
    <>
      <div className="status-backdrop" onClick={onClose} />
      <div
        className="status-popover"
        style={{ top: rect.bottom + 4, left: rect.left }}
        onClick={e => e.stopPropagation()}
      >
        {STATUS_OPTIONS.map(s => (
          <button
            key={s}
            className={`status-popover-item${s === current ? ' active' : ''}`}
            onClick={() => { onSelect(s); onClose(); }}
          >
            <span className="status-dot" style={{ background: STATUS_DOT[statusSlug(s)] || '#948979' }} />
            {s}
          </button>
        ))}
      </div>
    </>,
    document.body
  );
}

/* ── Company logo with 3-tier fallback ── */
function CompanyLogo({ company }) {
  const [stage, setStage] = useState(0);

  if (!company) return <span className="logo-fallback">?</span>;

  const domain = company.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com';

  if (stage >= 2) {
    return (
      <span className="logo-fallback">
        {company[0]?.toUpperCase() || '?'}
      </span>
    );
  }

  const src = stage === 0
    ? `https://logo.clearbit.com/${domain}`
    : `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

  return (
    <img
      key={stage}
      src={src}
      className="company-logo"
      onError={() => setStage(s => s + 1)}
      alt=""
      loading="lazy"
    />
  );
}

/* ── Column header icon helper ── */
function ThIcon({ children }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="th-icon">
      {children}
    </svg>
  );
}

/* ── Mobile card (shown below 768px) ── */
function MobileAppCard({ app, onView, onEdit, onDelete, onStatusClick }) {
  const [expanded, setExpanded] = useState(false);
  const score = app.analysisResult?.fit_score;
  const col = score != null ? scoreColor(score) : null;

  return (
    <div className="mobile-card">
      <div className="mobile-card-top">
        <div className="cell-company-row">
          <CompanyLogo company={app.company} />
          <div>
            <div className="cell-company">{app.company}</div>
            <div className="cell-role">{app.role}</div>
          </div>
        </div>
        <span
          className={`status-badge status-${statusSlug(app.status)} status-badge--clickable`}
          onClick={e => onStatusClick(app.applicationId, e.currentTarget.getBoundingClientRect())}
        >
          {app.status || 'Applied'}
        </span>
      </div>

      <div className="mobile-card-meta">
        <div className="mc-meta-item">
          <span className="mc-meta-label">DATE</span>
          <span className="cell-muted">{formatDate(app.applicationDate || app.savedAt)}</span>
        </div>
        {score != null && (
          <div className="mc-meta-item">
            <span className="mc-meta-label">SCORE</span>
            <span className="fit-pill" style={{ color: col, borderColor: col }}>
              {score}
            </span>
          </div>
        )}
        {app.salary && (
          <div className="mc-meta-item">
            <span className="mc-meta-label">SALARY</span>
            <span className="cell-muted">{formatSalary(app.salary, app.salaryType)}</span>
          </div>
        )}
      </div>

      {expanded && (
        <div className="mobile-card-more">
          {app.nextAction && (
            <div className="mc-row">
              <span className="mc-label">Next Action</span>
              <span className={`status-badge status-${statusSlug(app.nextAction)}`}>{app.nextAction}</span>
            </div>
          )}
          {app.referenceLink && (
            <div className="mc-row">
              <span className="mc-label">Link</span>
              <a href={app.referenceLink} target="_blank" rel="noopener noreferrer" className="ref-link">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                  <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
                Open link
              </a>
            </div>
          )}
          {app.notes && (
            <div className="mc-row mc-notes">
              <span className="mc-label">Notes</span>
              <span className="cell-muted">{app.notes}</span>
            </div>
          )}
        </div>
      )}

      <div className="mobile-card-footer">
        <div className="row-actions" style={{ opacity: 1 }}>
          {(app.analysisData || app.analysisResult) && (
            <button className="icon-btn icon-btn--view" title="View report" onClick={() => onView(app)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          )}
          <button className="icon-btn icon-btn--edit" title="Edit" onClick={() => onEdit(app)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="icon-btn icon-btn--delete" title="Delete" onClick={() => onDelete(app.applicationId)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </button>
        </div>
        <button className="mc-expand" onClick={() => setExpanded(e => !e)}>
          {expanded ? 'Less ▴' : 'More ▾'}
        </button>
      </div>
    </div>
  );
}

/* ── Sort arrow indicator ── */
function SortArrow({ field, sortField, sortDir }) {
  if (sortField !== field) return null;
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      {sortDir === 'asc'
        ? <polyline points="2,7 5,3 8,7" />
        : <polyline points="2,3 5,7 8,3" />
      }
    </svg>
  );
}

/* ── Page ── */
function DashboardPage({ onNavigate }) {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [editApp, setEditApp] = useState(null);
  const [viewApp, setViewApp] = useState(null);
  const [statusPopover, setStatusPopover] = useState(null); // { applicationId, rect }
  const [sortField, setSortField] = useState('date');
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    getHistory()
      .then(data => setApps(data.applications || []))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleAdded = (newApp) => { setApps(prev => [newApp, ...prev]); setShowAddModal(false); };

  const handleDelete = async () => {
    setDeleteLoading(true); setDeleteError(null);
    try {
      await deleteApplication(confirmDelete);
      setApps(prev => prev.filter(a => a.applicationId !== confirmDelete));
      setConfirmDelete(null);
    } catch (err) { setDeleteError(err.message); }
    finally { setDeleteLoading(false); }
  };

  const handleSaveEdit = (updated) => {
    setApps(prev => prev.map(a => a.applicationId === updated.applicationId ? updated : a));
    setEditApp(null);
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setStatusPopover(null);
    const snapshot = apps;
    setApps(curr => curr.map(a => a.applicationId === applicationId ? { ...a, status: newStatus } : a));
    try {
      await updateApplication({ applicationId, status: newStatus });
    } catch (err) {
      setApps(snapshot);
      console.error('Failed to update status:', err);
    }
  };

  const handleNextAction = async (applicationId, value) => {
    const snapshot = apps;
    setApps(curr => curr.map(a => a.applicationId === applicationId ? { ...a, nextAction: value } : a));
    try {
      await updateApplication({ applicationId, nextAction: value });
    } catch (err) {
      setApps(snapshot);
      console.error('Failed to update next action:', err);
    }
  };

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  if (loading) return <div className="dash-loading"><div className="spinner" /><p>Loading your applications…</p></div>;
  if (error) return <div className="error-banner">⚠ {error}</div>;

  const stats = computeStats(apps);

  const sortedApps = [...apps].sort((a, b) => {
    if (sortField === 'date') {
      const da = new Date(a.applicationDate || a.savedAt || 0).getTime();
      const db = new Date(b.applicationDate || b.savedAt || 0).getTime();
      return sortDir === 'asc' ? da - db : db - da;
    }
    if (sortField === 'company') {
      const ca = (a.company || '').toLowerCase();
      const cb = (b.company || '').toLowerCase();
      if (ca < cb) return sortDir === 'asc' ? -1 : 1;
      if (ca > cb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    }
    return 0;
  });

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-text">
          <h1>Application Dashboard</h1>
          <p>{apps.length === 0 ? 'No applications saved yet.' : `${apps.length} application${apps.length !== 1 ? 's' : ''} tracked`}</p>
        </div>
        <button className="add-btn" onClick={() => setShowAddModal(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Application
        </button>
      </div>

      {apps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
          </div>
          <h3>No applications tracked yet</h3>
          <p>Add one manually or run an analysis first.</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="empty-cta" onClick={() => setShowAddModal(true)}>Add Manually</button>
            <button className="empty-cta empty-cta--ghost" onClick={() => onNavigate('analyse')}>Start Analysing →</button>
          </div>
        </div>
      ) : (
        <>
          {/* ── Desktop table (hidden on mobile) ── */}
          <div className="table-wrap">
            <table className="app-table">
              <thead>
                <tr>
                  <th className="col-company col-sortable" onClick={() => toggleSort('company')}>
                    <span className="th-inner">
                      <ThIcon><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></ThIcon>
                      Company
                      <SortArrow field="company" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </th>
                  <th className="col-position">
                    <span className="th-inner">
                      <ThIcon><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></ThIcon>
                      Position
                    </span>
                  </th>
                  <th className="col-status">
                    <span className="th-inner">
                      <ThIcon><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></ThIcon>
                      Status
                    </span>
                  </th>
                  <th className="col-date col-sortable" onClick={() => toggleSort('date')}>
                    <span className="th-inner">
                      <ThIcon><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></ThIcon>
                      App Date
                      <SortArrow field="date" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </th>
                  <th className="col-salary">
                    <span className="th-inner">
                      <ThIcon><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></ThIcon>
                      Salary
                    </span>
                  </th>
                  <th className="col-next">
                    <span className="th-inner">
                      <ThIcon><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></ThIcon>
                      Next Action
                    </span>
                  </th>
                  <th className="col-link">
                    <span className="th-inner">
                      <ThIcon><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></ThIcon>
                      Link
                    </span>
                  </th>
                  <th className="col-score">
                    <span className="th-inner">
                      <ThIcon><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></ThIcon>
                      Score
                    </span>
                  </th>
                  <th className="col-actions">
                    <span className="th-inner">
                      <ThIcon><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></ThIcon>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedApps.map(app => {
                  const score = app.analysisResult?.fit_score;
                  const col = score != null ? scoreColor(score) : null;
                  return (
                    <tr key={app.applicationId}>
                      <td className="col-company">
                        <div className="cell-company-row">
                          <CompanyLogo company={app.company} />
                          <span className="cell-company cell-clamp" title={app.company}>{app.company}</span>
                        </div>
                      </td>
                      <td className="col-position">
                        <div className="cell-clamp cell-role" title={app.role}>{app.role}</div>
                      </td>
                      <td className="col-status">
                        <span
                          className={`status-badge status-${statusSlug(app.status)} status-badge--clickable`}
                          onClick={e => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setStatusPopover(p =>
                              p?.applicationId === app.applicationId ? null : { applicationId: app.applicationId, rect }
                            );
                          }}
                        >
                          {app.status || 'Applied'}
                        </span>
                      </td>
                      <td className="col-date cell-muted">{formatDate(app.applicationDate || app.savedAt)}</td>
                      <td className="col-salary cell-muted">{formatSalary(app.salary, app.salaryType) || <span style={{opacity:0.35}}>—</span>}</td>
                      <td className="col-next">
                        {(() => {
                          const effectiveNext = app.nextAction || 'Waiting';
                          return (
                            <select
                              className={`inline-select inline-select--${statusSlug(effectiveNext)}`}
                              value={effectiveNext}
                              onChange={e => handleNextAction(app.applicationId, e.target.value || null)}
                            >
                              <option value="">—</option>
                              {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
                            </select>
                          );
                        })()}
                      </td>
                      <td className="col-link">
                        {(app.referenceLink || '').trim() ? (
                          <a href={app.referenceLink} target="_blank" rel="noopener noreferrer" className="ref-icon-link" title={app.referenceLink}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#948979" strokeWidth="2" strokeLinecap="round">
                              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                            </svg>
                          </a>
                        ) : null}
                      </td>
                      <td className="col-score">
                        {score != null && (
                          <span className="fit-pill" style={{ color: col, borderColor: col }}>
                            {score}
                          </span>
                        )}
                      </td>
                      <td className="col-actions">
                        <div className="row-actions">
                          {(app.analysisData || app.analysisResult) && (
                            <button className="icon-btn icon-btn--view" title="View report" onClick={() => setViewApp(app)}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                                <circle cx="12" cy="12" r="3"/>
                              </svg>
                            </button>
                          )}
                          <button className="icon-btn icon-btn--edit" title="Edit" onClick={() => setEditApp(app)}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button className="icon-btn icon-btn--delete" title="Delete" onClick={() => setConfirmDelete(app.applicationId)}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                              <polyline points="3 6 5 6 21 6"/>
                              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                              <path d="M10 11v6M14 11v6"/>
                              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={9} className="table-footer">
                    <span>COUNT {apps.length}</span>
                    {stats.rangeMonths > 0 && <span> · RANGE {stats.rangeMonths} month{stats.rangeMonths !== 1 ? 's' : ''}</span>}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ── Mobile cards (shown below 768px) ── */}
          <div className="mobile-cards">
            {sortedApps.map(app => (
              <MobileAppCard
                key={app.applicationId}
                app={app}
                onView={setViewApp}
                onEdit={setEditApp}
                onDelete={setConfirmDelete}
                onStatusClick={(applicationId, rect) => setStatusPopover({ applicationId, rect })}
              />
            ))}
            <div className="mobile-footer">
              COUNT {apps.length}
              {stats.rangeMonths > 0 && ` · RANGE ${stats.rangeMonths} month${stats.rangeMonths !== 1 ? 's' : ''}`}
            </div>
          </div>
        </>
      )}

      {statusPopover && (
        <StatusPopover
          rect={statusPopover.rect}
          current={apps.find(a => a.applicationId === statusPopover.applicationId)?.status}
          onSelect={(s) => handleStatusChange(statusPopover.applicationId, s)}
          onClose={() => setStatusPopover(null)}
        />
      )}

      {showAddModal && <AddApplicationModal onClose={() => setShowAddModal(false)} onAdded={handleAdded} />}

      {confirmDelete && (
        <div className="confirm-overlay" onClick={() => { if (!deleteLoading) { setConfirmDelete(null); setDeleteError(null); } }}>
          <div className="confirm-box" onClick={e => e.stopPropagation()}>
            <p>Delete this application?</p>
            {deleteError && <p className="confirm-error">{deleteError}</p>}
            <div className="confirm-actions">
              <button className="btn-ghost-sm" disabled={deleteLoading} onClick={() => { setConfirmDelete(null); setDeleteError(null); }}>Cancel</button>
              <button className="btn-danger" disabled={deleteLoading} onClick={handleDelete}>
                {deleteLoading ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editApp && <EditModal app={editApp} onClose={() => setEditApp(null)} onSave={handleSaveEdit} />}
      {viewApp && <AnalysisDrawer app={viewApp} onClose={() => setViewApp(null)} />}
    </div>
  );
}

export default DashboardPage;
