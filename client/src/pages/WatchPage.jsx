import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { ProtectedPlayer } from '../components/ProtectedPlayer.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function WatchPage({ onOpenAuth, onOpenPay }) {
  const { user, eligibility, loadingAuth, refreshSession } = useAuth();
  const [streamSession, setStreamSession] = useState(null);
  const [loadingStream, setLoadingStream] = useState(false);
  const [lockedReason, setLockedReason] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const startedPassRef = useRef(null);

  const userId = user?.id || null;
  const activePassId = eligibility?.canWatch
    ? eligibility.pass?._id || eligibility.pass?.id || null
    : null;
  const latestStatus = eligibility?.latestPass?.status || '';

  useEffect(() => {
    if (loadingAuth) return;
    if (!userId) {
      startedPassRef.current = null;
      setStreamSession(null);
      setLockedReason('UNAUTHENTICATED');
      return;
    }

    if (!activePassId) {
      startedPassRef.current = null;
      setStreamSession(null);
      setLockedReason((prev) =>
        prev === 'SESSION_SUPERSEDED'
          ? prev
          : latestStatus === 'CONSUMED'
            ? 'CONSUMED'
            : 'NO_ACTIVE_PASS'
      );
      return;
    }

    if (startedPassRef.current === activePassId) {
      return;
    }

    let active = true;
    startedPassRef.current = activePassId;
    setLoadingStream(true);
    setLockedReason('');
    setErrorMessage('');

    apiFetch('/api/watch/start', { method: 'POST' })
      .then((res) => {
        if (active) {
          setStreamSession(res);
        }
      })
      .catch((err) => {
        if (!active) return;
        startedPassRef.current = null;
        setLockedReason(err.data?.reason || 'NO_ACTIVE_PASS');
        setErrorMessage(err.message);
      })
      .finally(() => {
        if (active) setLoadingStream(false);
      });

    return () => {
      active = false;
    };
  }, [userId, activePassId, latestStatus, loadingAuth]);

  const handlePassLocked = useCallback(
    (reason) => {
      startedPassRef.current = null;
      setStreamSession(null);
      setLockedReason(reason);
      refreshSession();
    },
    [refreshSession]
  );

  return (
    <main className="theater-shell">
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 20,
          }}
        >
          <Link to="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            Back to Home
          </Link>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--bg-maroon)',
              fontWeight: 800,
              fontSize: '0.9rem',
            }}
          >
            <BrandLogo className="inline-brand-logo" />
            RINKULRAJ FILMS • PRIVATE THEATER ROOM
          </span>
        </div>

        {loadingAuth || loadingStream ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <h2 style={{ color: 'var(--bg-maroon)', margin: '0 0 8px' }}>
              Preparing Encrypted Screening...
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Verifying your one-time WatchPass & AES-128 HLS stream key.
            </p>
          </div>
        ) : streamSession ? (
          <ProtectedPlayer
            streamSession={streamSession}
            onPassLocked={handlePassLocked}
          />
        ) : (
          <div className="card" style={{ maxWidth: 620, margin: '30px auto', textAlign: 'center', padding: 36 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 999,
                margin: '0 auto 16px',
                background: '#fdecec',
                border: '1.5px solid #f5b4b4',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {lockedReason === 'SESSION_SUPERSEDED' ? (
                <ShieldAlert size={28} color="#b91c1c" />
              ) : (
                <Lock size={28} color="#ae131c" />
              )}
            </div>

            <h2 style={{ margin: '0 0 10px', color: 'var(--bg-maroon)' }}>
              {lockedReason === 'CONSUMED'
                ? 'One-Time Screening Completed'
                : lockedReason === 'SESSION_SUPERSEDED'
                  ? 'Playback Active on Another Device'
                  : lockedReason === 'UNAUTHENTICATED'
                    ? 'Login Required to Watch'
                    : 'Active ₹10 Watch Pass Required'}
            </h2>

            <p style={{ color: 'var(--text-muted)', margin: '0 0 22px' }}>
              {errorMessage ||
                (lockedReason === 'CONSUMED'
                  ? 'Thank you for watching Mission Shakti ra Maa! Your single-view ticket is now locked. Pay ₹10 to unlock another screening.'
                  : lockedReason === 'SESSION_SUPERSEDED'
                    ? 'Only 1 active device/tab may stream a ticket at a time. Reload if you want to resume here (while your 12-hour window is open).'
                    : 'Verify your email address via OTP and pay ₹10 via UPI for instant streaming.')}
            </p>

            {!user ? (
              <button type="button" className="btn btn-primary" onClick={() => onOpenAuth('watch')}>
                Login with Email OTP
              </button>
            ) : lockedReason === 'SESSION_SUPERSEDED' ? (
              <button type="button" className="btn btn-gold" onClick={() => window.location.reload()}>
                Resume Here
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenPay('INDIVIDUAL_PPV')}
              >
                <Ticket size={18} />
                Pay ₹10 & Watch Once
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
