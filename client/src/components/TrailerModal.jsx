import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function TrailerModal({ open, youtubeId = 'uheYhjOlJkw', onClose }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <BrandLogo className="modal-brand-logo" />
          <h3 style={{ margin: 0, color: 'var(--bg-maroon)' }}>
            {t.filmTitle} — Official Trailer
          </h3>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          {t.presents}
        </p>

        <div
          style={{
            position: 'relative',
            paddingBottom: '56.25%',
            height: 0,
            borderRadius: 14,
            overflow: 'hidden',
            border: '1px solid var(--border-gold)',
          }}
        >
          <iframe
            title="Mission Shakti ra Maa Official Trailer"
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>

        <div
          style={{
            marginTop: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Controls, Fullscreen & Audio available on YouTube
          </span>
          <a
            href={`https://youtu.be/${youtubeId}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
          >
            YouTube
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
