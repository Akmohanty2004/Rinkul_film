import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Lock,
  Play,
  Share2,
  ShieldAlert,
  Ticket,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AudioGuideBar } from './AudioGuideBar.jsx';

export function HeroSection({ onOpenTrailer, onWatchOrPay }) {
  const { lang, t } = useLanguage();
  const { movie, eligibility, publicBaseUrl } = useAuth();
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(publicBaseUrl);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.origin);
    }
  }, []);

  const hasActivePass = Boolean(eligibility?.canWatch);
  const shareMessage = `${t.presents} ${t.filmTitle} (${t.filmSubtitle}). Watch full movie once for ₹${movie?.individualPriceInr || 10} via UPI: ${shareUrl}`;

  const handleCopy = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section className="hero-wrap">
      <div className="hero-cinema-card">
        <div className="container hero-desktop-grid">
          <div className="poster-stage">
            <div className="poster-frame">
              <img
                src={movie?.posterUrl || '/assets/mission-shakti-ra-maa-poster.jpg'}
                alt="Rinkulraj Films Presents Mission Shakti ra Maa Official Poster"
                loading="eager"
              />
              <div className="poster-badge-bar">
                <span>🎬 {movie?.genre || 'Docu-Drama'}</span>
                <span>⏱ 2 Hrs 12 Min</span>
                <span>₹{movie?.individualPriceInr || 10} PPV</span>
              </div>
            </div>
          </div>

          <div className="hero-content-panel">
            <div className="hero-presents">{t.presents}</div>

            <h1 className="hero-title">
              {movie?.titles?.[lang] || t.filmTitle}
              <span className="hero-title-sub">
                DOCU-DRAMA • 2 HRS 12 MINUTES • PRODUCER - ANJU MOHANTA
              </span>
            </h1>

            <div className="hero-chips">
              <span className="chip-yellow">🎬 {movie?.genre || 'Docu-Drama'}</span>
              <span className="chip-dark">⏱ 2 Hrs 12 Minutes</span>
              <span className="chip-light">RINKULRAJ FILMS</span>
            </div>

            <p className="hero-tagline">
              {movie?.tagline?.[lang] ||
                'ଗାଁର ମାଆମାନଙ୍କ ନିଜ କାହାଣୀ — ଗରିବରୁ ସ୍ବାବଲମ୍ବୀ, ବେବଶରୁ ଶକ୍ତି ପର୍ଯ୍ୟନ୍ତ'}
            </p>

            <div className="hero-cta-row">
              {hasActivePass ? (
                <Link to="/watch" className="btn btn-gold">
                  <Play size={18} />
                  {t.watchNow} ({eligibility.pass?.ticketCode})
                </Link>
              ) : (
                <button type="button" className="btn btn-primary" onClick={onWatchOrPay}>
                  <Ticket size={18} />
                  {t.payWatchOnce}
                </button>
              )}

              <button type="button" className="btn btn-white" onClick={onOpenTrailer}>
                <Play size={17} />
                {t.watchTrailer}
              </button>
            </div>

            <div className="security-pill-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Lock size={14} /> {t.oneTimeBadge}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldAlert size={14} /> {t.noDownloadBadge}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <CheckCircle2 size={14} /> {t.verifiedUpiBadge}
              </span>
            </div>

            <div className="share-strip">
              <strong style={{ fontSize: '0.84rem', color: 'var(--gold-400)' }}>
                {t.shareInvite}
              </strong>
              <a
                className="btn btn-outline-dark btn-sm"
                target="_blank"
                rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
              >
                <Share2 size={14} />
                {t.shareWhatsApp}
              </a>
              <a
                className="btn btn-outline-dark btn-sm"
                target="_blank"
                rel="noreferrer"
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
              >
                {t.shareFacebook}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '20px' }}>
        <AudioGuideBar />

        <div className="copy-invite-card">
          <div style={{ minWidth: 0, flex: '1 1 260px' }}>
            <strong style={{ display: 'block', fontSize: '0.82rem', color: 'var(--bg-maroon)' }}>
              ସାଙ୍ଗମାନଙ୍କୁ ପଠାଇବା ପାଇଁ ଲେଖା:
            </strong>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>{shareMessage}</span>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleCopy}>
            <Copy size={14} />
            {copied ? t.copied : t.copyText}
          </button>
        </div>
      </div>
    </section>
  );
}
