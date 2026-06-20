import React, { useRef, useState } from 'react';
import './ResumeUpload.css';

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ResumeUpload({ fileName, onReady }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState(null);

  const handleFile = async (file) => {
    setFileError(null);
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setFileError('Only PDF files are supported.');
      return;
    }
    const base64 = await readAsBase64(file);
    onReady(base64, file.name);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleChange = (e) => {
    handleFile(e.target.files[0]);
    e.target.value = '';
  };

  if (fileName) {
    return (
      <div className="upload-zone upload-zone--done">
        <svg className="upload-check-icon" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <div className="upload-done-info">
          <span className="upload-done-name">{fileName}</span>
          <button className="upload-replace" onClick={() => inputRef.current.click()}>
            Replace
          </button>
        </div>
        <input ref={inputRef} type="file" accept="application/pdf" className="upload-hidden-input" onChange={handleChange} />
      </div>
    );
  }

  return (
    <div
      className={`upload-zone upload-zone--idle${dragging ? ' upload-zone--drag' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current.click()}
    >
      <svg className="upload-icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
      <span className="upload-main-text">Drop your resume here</span>
      <span className="upload-sub-text">
        or <span className="upload-browse">browse</span> — PDF only
      </span>
      {fileError && <span className="upload-error-inline">{fileError}</span>}
      <input ref={inputRef} type="file" accept="application/pdf" className="upload-hidden-input" onChange={handleChange} />
    </div>
  );
}

export default ResumeUpload;
