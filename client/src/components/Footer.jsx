import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <BrandLogo className="footer-brand-logo" />
              <strong
                style={{
                  color: 'var(--gold-400)',
                  fontSize: '1.08rem',
                  display: 'block',
                  lineHeight: 1.3,
                }}
              >
                RINKULRAJ FILMS • ମିଶନ୍ ଶକ୍ତି ର ମା
              </strong>
            </div>
            <p style={{ margin: '0 0 12px', color: '#f8ebd2', fontSize: '0.9rem' }}>
              Produced by Anju Mohanta & Team • Story, Screenplay, Lyrics & Direction by Nirmal Mohanta.
            </p>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                color: '#6ee7b7',
                fontSize: '0.82rem',
              }}
            >
              <ShieldCheck size={15} />
              Official Pay-Per-View Streaming • Verified Razorpay UPI Checkout
            </div>
          </div>

          <div>
            <strong style={{ color: '#fff', display: 'block', marginBottom: 10 }}>
              {t.helpTitle}
            </strong>
            <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: '#f8ebd2' }}>
              {t.helpHours}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <a
                href="https://wa.me/?text=Namaskar%20Rinkulraj%20Films%20Support"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline-dark btn-sm"
              >
                <MessageCircle size={15} />
                WhatsApp Support
              </a>
              <Link to="/admin" className="btn btn-gold btn-sm">
                <ShieldCheck size={15} />
                Producer Admin
              </Link>
            </div>
          </div>

          <div>
            <strong style={{ color: '#fff', display: 'block', marginBottom: 10 }}>
              Film Sections & Policies
            </strong>
            <div className="footer-links">
              <Link to="/pass">{t.navPass}</Link>
              <Link to="/story">{t.navStory}</Link>
              <Link to="/why-watch">{t.navWhyWatch}</Link>
              <Link to="/cast">{t.navCast}</Link>
              <Link to="/how-to-watch">{t.navHowToWatch}</Link>
              <Link to="/shg-booking">{t.navShg}</Link>
              <Link to="/about">About Rinkulraj Films</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms & Anti-Piracy Policy</Link>
              <Link to="/refund-policy">Refund & Cancellation Policy</Link>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.16)',
            paddingTop: 18,
            fontSize: '0.82rem',
            color: '#e5cdb0',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span>© {new Date().getFullYear()} Rinkulraj Films. All Rights Reserved.</span>
          <span>Mission Shakti ra Maa • One-Time Protected Screening</span>
        </div>
      </div>
    </footer>
  );
}
