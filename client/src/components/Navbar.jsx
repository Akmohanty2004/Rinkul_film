import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Mail, Play, ShieldCheck, Sparkles, Ticket, LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function Navbar({ onOpenAuth, onOpenPay, onReplayIntro, onRequestLogout }) {
  const { lang, setLang, t } = useLanguage();
  const { user, eligibility } = useAuth();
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
          <BrandLogo className="brand-crest-logo" />
          <div className="brand-text">
            <strong>{t.brand}</strong>
            <span>ମିଶନ୍ ଶକ୍ତି ର ମା</span>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Main Navigation">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navHome}
          </NavLink>
          <NavLink to="/pass" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navPass}
          </NavLink>
          <NavLink to="/story" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navStory}
          </NavLink>
          <NavLink to="/why-watch" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navWhyWatch}
          </NavLink>
          <NavLink to="/cast" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navCast}
          </NavLink>
          <NavLink to="/how-to-watch" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navHowToWatch}
          </NavLink>
          <NavLink to="/shg-booking" className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.navShg}
          </NavLink>
          <NavLink
            to="/admin"
            className={({ isActive }) => `nav-admin-link ${isActive ? 'active' : ''}`}
          >
            <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {t.navAdmin}
          </NavLink>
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
              <span className="hide-md-label">{t.replayIntro}</span>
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

          {!user && (
            <button
              type="button"
              className="btn btn-outline-dark btn-sm hide-xs"
              onClick={() => onOpenAuth('login')}
            >
              <Mail size={14} />
              <span>{t.navLogin}</span>
            </button>
          )}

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
              className="btn btn-outline-dark btn-sm hide-xs"
              onClick={onRequestLogout}
              title={`Logout ${user.maskedEmail}`}
              aria-label="Logout"
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="mobile-auth-strip">
        <div className="container mobile-auth-strip-inner">
          {user ? (
            <div className="mobile-user-cluster">
              <span className="mobile-user-badge" title={user.maskedEmail}>
                {user.maskedEmail}
              </span>
              <button
                type="button"
                className="btn btn-outline-dark btn-xs"
                onClick={onRequestLogout}
                aria-label="Logout"
              >
                <LogOut size={13} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-outline-dark btn-xs"
              onClick={() => onOpenAuth('login')}
            >
              <Mail size={13} />
              <span>{t.navLogin}</span>
            </button>
          )}

          {hasActivePass ? (
            <Link to="/watch" className="btn btn-gold btn-xs">
              <Play size={13} />
              <span>{t.watchNow}</span>
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-gold btn-xs"
              onClick={() => (user ? onOpenPay('INDIVIDUAL_PPV') : onOpenAuth('pay'))}
            >
              <Ticket size={13} />
              <span>{t.loginPay}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
