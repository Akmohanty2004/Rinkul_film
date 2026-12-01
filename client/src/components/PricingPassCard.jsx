import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, Play, ShieldCheck, Ticket } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function PricingPassCard({ onBuyIndividual, onBuyGroup }) {
  const { t } = useLanguage();
  const { movie, stats, eligibility } = useAuth();
  const activePass = eligibility?.canWatch ? eligibility.pass : null;
  const latestPass = eligibility?.latestPass;

  const priceInr = movie?.individualPriceInr || 10;
  const groupPriceInr = movie?.shgGroupPriceInr || 100;
  const target = stats?.communityGoalTarget || 1500000;
  const current = stats?.communityGoalCurrent || 1230000;
  const pct = Math.min(100, Math.round((current / target) * 100));

  return (
    <section id="watch-pass" className="section">
      <div className="container">
        <div className="pricing-grid">
          <div className="offer-box">
            <div className="offer-red-banner">
              <span>{t.offerEyebrow}</span>
              <h3>{t.offerHeading}</h3>
            </div>

            <div className="offer-body">
              <div className="price-row">
                <span className="price-big">₹{priceInr}</span>
                <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>{t.priceUnit}</span>
              </div>

              <div className="cream-mini-grid">
                <div className="cream-mini-chip">{t.passChipPayOnce}</div>
                <div className="cream-mini-chip">{t.passChipWatchOnce}</div>
                <div className="cream-mini-chip">{t.passChipNoDownload}</div>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 20px',
                  display: 'grid',
                  gap: 9,
                }}
              >
                {t.priceBullets.map((line) => (
                  <li
                    key={line}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      color: 'var(--text-muted)',
                      fontSize: '0.92rem',
                    }}
                  >
                    <Check size={17} color="#0e8a5f" style={{ flexShrink: 0, marginTop: 4 }} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {activePass ? (
                  <Link to="/watch" className="btn btn-gold" style={{ flex: '1 1 200px' }}>
                    <Play size={18} />
                    {t.watchNow} ({activePass.ticketCode})
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: '1 1 200px' }}
                    onClick={onBuyIndividual}
                  >
                    <Ticket size={18} />
                    {t.payWatchOnce}
                  </button>
                )}

                <button type="button" className="btn btn-outline" onClick={onBuyGroup}>
                  SHG Group Pass — ₹{groupPriceInr}
                </button>
              </div>

              <div className="upi-pills">
                {['UPI QR', 'PhonePe', 'Google Pay', 'Paytm', 'Cards / NetBanking'].map((method) => (
                  <span key={method} className="upi-pill">
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            className="ticket-stub"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BrandLogo className="ticket-brand-logo" />
                  <div>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        letterSpacing: '0.14em',
                        color: 'var(--amber-600)',
                        fontWeight: 800,
                      }}
                    >
                      RINKULRAJ DIGITAL PASS
                    </span>
                    <h3 style={{ margin: '2px 0 0', color: 'var(--bg-maroon)' }}>{t.filmTitle}</h3>
                  </div>
                </div>
                <span className={`ticket-stamp ${activePass ? '' : 'locked'}`}>
                  {activePass
                    ? `ACTIVE • ${activePass.ticketCode}`
                    : latestPass?.status === 'CONSUMED'
                      ? 'WATCHED • BUY NEW ₹10'
                      : '1-TIME SCREENING'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--bg-maroon)',
                  fontWeight: 700,
                }}
              >
                <ShieldCheck size={18} color="#0e8a5f" />
                <span>Anti-Piracy & Stream Rules</span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 8 }}>
                Each ₹{priceInr} payment unlocks <strong>1 complete online screening</strong> encrypted
                via AES-128 HLS. Downloading, raw file saving, and simultaneous multi-device sharing
                are disabled on the server.
              </p>

              <div
                style={{
                  marginTop: 14,
                  padding: 14,
                  borderRadius: 14,
                  background: '#fdf6e7',
                  border: '1px solid var(--border-warm)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <Lock size={18} color="#ae131c" />
                <div style={{ fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                  <strong>Verified Paid Online Tickets:</strong>{' '}
                  <span style={{ color: 'var(--crimson-600)', fontWeight: 800 }}>
                    {stats?.verifiedOnlineTickets ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.85rem',
                  color: 'var(--text-dark)',
                }}
              >
                <span>{t.communityGoal}</span>
                <strong style={{ color: 'var(--crimson-600)' }}>{pct}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                15 Lakh Mission Shakti Movement • Odisha
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
