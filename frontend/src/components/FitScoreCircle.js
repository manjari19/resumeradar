import React, { useState, useEffect } from 'react';

function scoreColor(score) {
  if (score >= 75) return '#4ade80';
  if (score >= 60) return '#fbbf24';
  return '#f87171';
}

function FitScoreCircle({ score, size = 152 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const startTime = performance.now();
    const animate = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(score * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    const raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const stroke = Math.max(6, size * 0.072);
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const filled = (display / 100) * circ;
  const color = scoreColor(score);
  const fontSize = size >= 120 ? '2.1rem' : '1.1rem';
  const labelSize = size >= 120 ? '0.65rem' : '0';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          style={{ stroke: 'var(--track-color)' }}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${filled} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)', textAlign: 'center',
      }}>
        <div style={{ fontSize, fontWeight: 700, color, lineHeight: 1 }}>{display}</div>
        {labelSize !== '0' && (
          <div style={{ fontSize: labelSize, fontWeight: 600, color: 'var(--accent)', marginTop: 5, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Fit Score
          </div>
        )}
      </div>
    </div>
  );
}

export default FitScoreCircle;
