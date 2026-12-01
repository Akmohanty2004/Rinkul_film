import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function OpeningReveal({ replayTrigger, onDone }) {
  const { t } = useLanguage();
  const [phase, setPhase] = useState('idle'); // idle | showing | curtains-open | closing

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) return undefined;

    const alreadySeen = window.sessionStorage.getItem('rrf_intro_seen') === '1';
    if (alreadySeen && !replayTrigger) return undefined;

    setPhase('showing');

    const curtainTimer = window.setTimeout(() => {
      setPhase('curtains-open');
    }, 1150);

    const closeTimer = window.setTimeout(() => {
      setPhase('closing');
      window.sessionStorage.setItem('rrf_intro_seen', '1');
    }, 1900);

    const endTimer = window.setTimeout(() => {
      setPhase('idle');
      onDone?.();
    }, 2500);

    return () => {
      window.clearTimeout(curtainTimer);
      window.clearTimeout(closeTimer);
      window.clearTimeout(endTimer);
    };
  }, [replayTrigger, onDone]);

  const handleSkip = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('rrf_intro_seen', '1');
    }
    setPhase('idle');
    onDone?.();
  };

  if (phase === 'idle') return null;

  const overlayClass = [
    'opening-overlay',
    phase === 'curtains-open' ? 'curtains-open' : '',
    phase === 'closing' ? 'curtains-open is-closing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={overlayClass} aria-hidden="true">
      <div className="opening-curtain left" />
      <div className="opening-curtain right" />

      <button type="button" className="opening-skip" onClick={handleSkip}>
        {t.skipIntro}
      </button>

      <div className="opening-stage">
        <div className="opening-diya opening-logo-ring">
          <BrandLogo className="opening-logo-img" />
        </div>
        <div className="opening-presents">{t.presents}</div>
        <h2 className="opening-title-odia">ମିଶନ୍ ଶକ୍ତି ର ମା</h2>
        <p className="opening-subtitle">{t.introTagline}</p>
      </div>
    </div>
  );
}
