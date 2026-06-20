import React, { useState } from 'react';
import { saveApplication } from '../api';
import './SaveModal.css';

function SaveModal({ analysis, onClose, onSaved }) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({ company: '', role: '', salary: '', referenceLink: '', applicationDate: today });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveApplication({
        company: form.company.trim(),
        role: form.role.trim(),
        salary: form.salary.trim() || null,
        referenceLink: form.referenceLink.trim() || null,
        applicationDate: form.applicationDate || today,
        analysisResult: analysis,
        analysisData: analysis,
        suggestedProject: analysis?.suggested_project ?? null,
      });
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Save Application</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label>Company <span className="req">*</span></label>
            <input name="company" value={form.company} onChange={onChange} placeholder="e.g. Stripe" autoFocus />
          </div>
          <div className="modal-field">
            <label>Role <span className="req">*</span></label>
            <input name="role" value={form.role} onChange={onChange} placeholder="e.g. Software Engineer" />
          </div>
          <div className="modal-field">
            <label>Salary <span className="opt">(optional)</span></label>
            <input name="salary" value={form.salary} onChange={onChange} placeholder="e.g. $130,000" />
          </div>
          <div className="modal-field">
            <label>Job Posting URL <span className="opt">(optional)</span></label>
            <input name="referenceLink" value={form.referenceLink} onChange={onChange} placeholder="https://…" type="url" />
          </div>
          <div className="modal-field">
            <label>Application Date</label>
            <input name="applicationDate" value={form.applicationDate} onChange={onChange} type="date" />
          </div>
          {error && <div className="modal-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SaveModal;
