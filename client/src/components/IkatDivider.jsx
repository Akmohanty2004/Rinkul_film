import React from 'react';

export function IkatDivider() {
  return (
    <div
      style={{
        width: '100%',
        height: '18px',
        overflow: 'hidden',
        opacity: 0.6,
        margin: '8px 0',
      }}
      aria-hidden="true"
    >
      <svg width="100%" height="18" preserveAspectRatio="none">
        <defs>
          <pattern id="sambalpuri-ikat" width="48" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 9 L12 2 L24 9 L12 16 Z" fill="none" stroke="#d9a441" strokeWidth="1.2" />
            <circle cx="12" cy="9" r="2" fill="#d11d27" />
            <path d="M24 9 L36 2 L48 9 L36 16 Z" fill="none" stroke="#d11d27" strokeWidth="1.2" />
            <circle cx="36" cy="9" r="2" fill="#f6c453" />
          </pattern>
        </defs>
        <rect width="100%" height="18" fill="url(#sambalpuri-ikat)" />
      </svg>
    </div>
  );
}
