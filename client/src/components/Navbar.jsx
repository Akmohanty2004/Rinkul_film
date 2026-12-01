import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, ShieldCheck, Sparkles, Ticket, LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar({ onOpenAuth, onOpenPay, onReplayIntro }) {
  const { lang, setLang, t } = useLanguage();
  const { user, eligibility, logout } = useAuth();
  const [largeText, setLargeText] = useState(false);
  const hasActivePass = Boolean(eligibility?.canWatch);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('large-text', largeText);
    }
  }, [largeText]);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <div className="brand-crest">RRF</div>
          <div className="brand-text">
            <strong>{t.brand}</strong>
            <span>ମିଶନ୍ ଶକ୍ତି ର ମା</span>
          </div>
        </Link>

        <nav className="nav-links">
          <a href="/#story">{t.navStory}</a>
          <a href="/#cast">{t.navCast}</a>
          <a href="/#shg-booking">{t.navShg}</a>
          <Link to="/admin" style={{ color: 'var(--gold-400)', fontWeight: 700 }}>
            <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Admin
          </Link>
        </nav>

        <div className="nav-actions">
          {onReplayIntro && (
            <button
              type="button"
              className="btn btn-outline-dark btn-sm hide-xs"
              onClick={onReplayIntro}
              title={t.replayIntro}
            >
              <Sparkles size={14} />
              <span>{t.replayIntro}</span>
            </button>
          )}

          <div className="lang-pill-top" role="group" aria-label="Language switcher">
            {[
              { id: 'or', label: 'ଓଡ଼ିଆ' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'en', label: 'EN' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`lang-btn ${lang === item.id ? 'active' : ''}`}
                onClick={() => setLang(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="text-size-btn"
            onClick={() => setLargeText((v) => !v)}
            title="Toggle Larger Text Size"
            aria-label="Toggle Larger Text Size"
          >
            T
          </button>

          {hasActivePass ? (
            <Link to="/watch" className="btn btn-gold btn-sm hide-xs">
              <Play size={14} />
              <span>{t.watchNow}</span>
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-gold btn-sm hide-xs"
              onClick={() => (user ? onOpenPay('INDIVIDUAL_PPV') : onOpenAuth('pay'))}
            >
              <Ticket size={14} />
              <span>{t.loginPay}</span>
            </button>
          )}

          {user && (
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              onClick={logout}
              title={`Logout ${user.maskedEmail}`}
              aria-label="Logout"
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
