import React, { useState } from 'react';
import { saveApplication } from '../api';
import './EditModal.css';

const STATUS_OPTIONS = ['Saved', 'Applied', 'Phone Screen', 'Interview', 'Offer', 'Rejected', 'Waiting', 'No Reply', 'Follow Up'];
const SALARY_TYPES = [{ value: 'Yearly', label: '/ yr' }, { value: 'Monthly', label: '/ mo' }, { value: 'Hourly', label: '/ hr' }];

function AddApplicationModal({ onClose, onAdded }) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    company: '', role: '', status: 'Saved', applicationDate: today,
    salary: '', salaryType: 'Yearly', referenceLink: '', nextAction: '', notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.');
      return;
    }
    const salaryRaw = form.salary.trim() || null;

    setSaving(true);
    setError(null);
    try {
      const data = await saveApplication({
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        applicationDate: form.applicationDate || today,
        salary: salaryRaw,
        salaryType: salaryRaw ? form.salaryType : null,
        referenceLink: form.referenceLink.trim() || null,
        nextAction: form.nextAction || null,
        notes: form.notes.trim() || null,
        analysisResult: null,
        analysisData: null,
        suggestedProject: null,
      });
      onAdded({
        applicationId: data.applicationId,
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        applicationDate: form.applicationDate || today,
        salary: salaryRaw,
        salaryType: salaryRaw ? form.salaryType : null,
        referenceLink: form.referenceLink.trim() || null,
        nextAction: form.nextAction || null,
        notes: form.notes.trim() || null,
        analysisResult: null,
        analysisData: null,
        savedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box modal-box--wide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Application</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-row">
            <div className="modal-field">
              <label>Company <span className="req">*</span></label>
              <input name="company" value={form.company} onChange={onChange} placeholder="e.g. Stripe" autoFocus />
            </div>
            <div className="modal-field">
              <label>Position <span className="req">*</span></label>
              <input name="role" value={form.role} onChange={onChange} placeholder="e.g. Software Engineer" />
            </div>
          </div>
          <div className="modal-row">
            <div className="modal-field">
              <label>Status</label>
              <select name="status" value={form.status} onChange={onChange} className="modal-select">
                {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="modal-field">
              <label>Application Date</label>
              <input name="applicationDate" value={form.applicationDate} onChange={onChange} type="date" />
            </div>
          </div>
          <div className="modal-field">
            <label>Salary <span className="opt">(optional)</span></label>
            <div className="salary-input-group">
              <input name="salary" value={form.salary} onChange={onChange} placeholder="e.g. 89,000" />
              <select name="salaryType" value={form.salaryType} onChange={onChange} className="modal-select salary-type-select">
                {SALARY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-row">
            <div className="modal-field">
              <label>Next Action <span className="opt">(optional)</span></label>
              <select name="nextAction" value={form.nextAction} onChange={onChange} className="modal-select">
                <option value="">—</option>
                {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="modal-field">
              <label>Reference Link <span className="opt">(optional)</span></label>
              <input name="referenceLink" value={form.referenceLink} onChange={onChange} placeholder="https://…" type="url" />
            </div>
          </div>
          <div className="modal-field">
            <label>Notes <span className="opt">(optional)</span></label>
            <textarea name="notes" value={form.notes} onChange={onChange} placeholder="Any notes about this application…" rows={3} className="modal-textarea" />
          </div>
          {error && <div className="modal-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Adding…' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddApplicationModal;
