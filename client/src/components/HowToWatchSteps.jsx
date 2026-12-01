import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Play } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function HowToWatchSteps({ onOpenAuth, onOpenPay }) {
  const { t } = useLanguage();
  const { user, eligibility } = useAuth();
  const activePass = eligibility?.canWatch ? eligibility.pass : null;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">{t.stepsEyebrow}</div>
          <h2 className="section-title">{t.stepsHeading}</h2>
        </div>

        <div className="steps-grid">
          {t.steps.map((step) => (
            <div key={step.num} className="card">
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#fcebd0',
                  border: '1px solid #e7c27d',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--bg-maroon)',
                  fontWeight: 800,
                  marginBottom: 12,
                }}
              >
                {step.num}
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', color: 'var(--bg-maroon)' }}>
                {step.title}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          {activePass ? (
            <Link to="/watch" className="btn btn-gold">
              <Play size={17} />
              {t.watchNow} ({activePass.ticketCode})
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => (user ? onOpenPay('INDIVIDUAL_PPV') : onOpenAuth('pay'))}
            >
              <Mail size={17} />
              {user ? t.payWatchOnce : `${t.steps[0].title} →`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
