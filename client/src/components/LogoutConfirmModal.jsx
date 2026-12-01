import React, { useEffect, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function LogoutConfirmModal({ open, onClose }) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      setSubmitting(false);
      return undefined;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleConfirmLogout = async () => {
    setError('');
    setSubmitting(true);
    try {
      await logout();
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to log out right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="modal-box logout-confirm-box"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={() => {
            if (!submitting) onClose();
          }}
          aria-label="Close"
        >
          <X size={16} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: 'var(--bg-maroon)',
            fontWeight: 800,
            fontSize: '0.8rem',
            letterSpacing: '0.08em',
            marginBottom: 14,
          }}
        >
          <BrandLogo className="modal-brand-logo" />
          <span>{t.brand}</span>
        </div>

        <div className="logout-icon-badge" aria-hidden="true">
          <LogOut size={26} color="#ae131c" />
        </div>

        <h3
          id="logout-confirm-title"
          style={{ margin: '0 0 8px', color: 'var(--bg-maroon)', textAlign: 'center' }}
        >
          {t.logoutTitle}
        </h3>

        <p
          style={{
            margin: '0 0 14px',
            color: 'var(--text-muted)',
            fontSize: '0.93rem',
            textAlign: 'center',
          }}
        >
          {t.logoutPrompt}
        </p>

        {user?.maskedEmail && (
          <div className="logout-account-pill">
            <span>{t.logoutSignedInAs}</span>
            <strong>{user.maskedEmail}</strong>
          </div>
        )}

        {error && (
          <div
            style={{
              color: '#b91c1c',
              fontSize: '0.85rem',
              fontWeight: 600,
              textAlign: 'center',
              marginBottom: 12,
            }}
          >
            {error}
          </div>
        )}

        <div className="logout-actions-row">
          <button
            type="button"
            className="btn btn-outline"
            disabled={submitting}
            onClick={onClose}
          >
            {t.logoutCancel}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={handleConfirmLogout}
          >
            <LogOut size={16} />
            <span>{submitting ? t.logoutWorking : t.logoutConfirm}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
