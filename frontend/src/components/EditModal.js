import React, { useState } from 'react';
import { updateApplication } from '../api';
import './EditModal.css';

const STATUS_OPTIONS = ['Saved', 'Applied', 'Phone Screen', 'Interview', 'Offer', 'Rejected', 'Waiting', 'No Reply', 'Follow Up'];
const SALARY_TYPES = [{ value: 'Yearly', label: '/ yr' }, { value: 'Monthly', label: '/ mo' }, { value: 'Hourly', label: '/ hr' }];

function parseSalary(str) {
  if (!str) return { salary: '', salaryType: 'Yearly' };
  const m = String(str).match(/^(.+)\/(yr|mo|hr)$/i);
  if (m) {
    const map = { yr: 'Yearly', mo: 'Monthly', hr: 'Hourly' };
    return { salary: m[1], salaryType: map[m[2].toLowerCase()] || 'Yearly' };
  }
  return { salary: str, salaryType: 'Yearly' };
}

function EditModal({ app, onClose, onSave }) {
  const { salary: parsedSalary, salaryType: parsedSalaryType } = parseSalary(app.salary);
  const [form, setForm] = useState({
    company: app.company || '',
    role: app.role || '',
    status: app.status || 'Applied',
    applicationDate: app.applicationDate ? app.applicationDate.split('T')[0] : '',
    salary: parsedSalary,
    salaryType: app.salaryType || parsedSalaryType,
    referenceLink: app.referenceLink || '',
    nextAction: app.nextAction || '',
    notes: app.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) return;
    const salaryRaw = form.salary.trim() || null;
    setSaving(true);
    setSaveError(null);
    try {
      await updateApplication({
        applicationId: app.applicationId,
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        salary: salaryRaw,
        salaryType: salaryRaw ? form.salaryType : null,
        referenceLink: form.referenceLink.trim() || null,
        notes: form.notes.trim() || null,
        applicationDate: form.applicationDate || null,
        nextAction: form.nextAction || null,
      });
      onSave({ ...app, ...form, salary: salaryRaw, salaryType: salaryRaw ? form.salaryType : null });
    } catch (err) {
      setSaveError(err.message || 'Failed to save. Please try again.');
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box modal-box--wide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Application</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-row">
            <div className="modal-field">
              <label>Company <span className="req">*</span></label>
              <input name="company" value={form.company} onChange={onChange} autoFocus />
            </div>
            <div className="modal-field">
              <label>Position <span className="req">*</span></label>
              <input name="role" value={form.role} onChange={onChange} />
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
            <textarea name="notes" value={form.notes} onChange={onChange} placeholder="Any notes…" rows={3} className="modal-textarea" />
          </div>
          {saveError && <div className="modal-save-error">{saveError}</div>}
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditModal;
