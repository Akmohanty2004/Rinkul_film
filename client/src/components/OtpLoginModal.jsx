import React, { useEffect, useRef, useState } from 'react';
import { Lock, Mail, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { BrandLogo } from './BrandLogo.jsx';

export function OtpLoginModal({ open, onClose, onSuccess }) {
  const { lang } = useLanguage();
  const { setUser, setEligibility } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('email'); // email | otp
  const [devOtpHint, setDevOtpHint] = useState('');
  const [providerMode, setProviderMode] = useState('dev');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const emailInputRef = useRef(null);
  const otpInputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setError('');
      setLoading(false);
      return undefined;
    }

    const focusTimer = window.setTimeout(() => {
      if (step === 'email') {
        emailInputRef.current?.focus();
      } else {
        otpInputRef.current?.focus();
      }
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, step, loading, onClose]);

  if (!open) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email, lang }),
      });
      setDevOtpHint(res.devOtp || '');
      setProviderMode(res.providerMode || 'dev');
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
      setUser(res.user);
      setEligibility(res.eligibility);
      setStep('email');
      setOtp('');
      setDevOtpHint('');
      onSuccess?.(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={() => {
            if (!loading) onClose();
          }}
          aria-label="Close"
        >
          <X size={16} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: 'var(--bg-maroon)',
            marginBottom: 8,
          }}
        >
          <BrandLogo className="modal-brand-logo" />
          <Mail size={18} />
          <strong>Email OTP Login</strong>
        </div>
        <h3 style={{ margin: '0 0 8px', color: 'var(--text-dark)' }}>
          {step === 'email' ? 'Enter Your Email Address' : 'Enter 6-Digit Email OTP'}
        </h3>
        <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          {step === 'email'
            ? 'Your one-time screening ticket is safely linked to your email address.'
            : providerMode === 'smtp'
              ? `We sent a 6-digit verification code to ${email}.`
              : `Verification code generated for ${email}.`}
        </p>

        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="form-grid">
            <input
              ref={emailInputRef}
              className="input"
              type="email"
              required
              autoComplete="email"
              placeholder="e.g. yourname@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error && (
              <div style={{ color: '#b91c1c', fontSize: '0.85rem', fontWeight: 600 }}>{error}</div>
            )}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Sending Email OTP...' : 'Send Email OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="form-grid">
            {devOtpHint && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#fff7e6',
                  border: '1px solid var(--gold-500)',
                  color: 'var(--bg-maroon)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  Preview OTP: <strong>{devOtpHint}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setOtp(devOtpHint)}
                >
                  Auto-fill
                </button>
              </div>
            )}

            <input
              ref={otpInputRef}
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            {error && (
              <div style={{ color: '#b91c1c', fontSize: '0.85rem', fontWeight: 600 }}>{error}</div>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={loading}
                onClick={() => {
                  setStep('email');
                  setError('');
                }}
              >
                Back
              </button>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }} disabled={loading}>
                <Lock size={15} />
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
