import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Clapperboard, Home, Play, ShieldCheck, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export function MobileBottomNav({ trailerOpen = false, onOpenTrailer, onCloseTrailer }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();

  const handleLinkClick = () => {
    onCloseTrailer?.();
  };

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <Link
        to="/"
        onClick={handleLinkClick}
        className={`mobile-bottom-item ${!trailerOpen && pathname === '/' ? 'active' : ''}`}
      >
        <Home size={18} />
        <span>{t.navHome}</span>
      </Link>

      <Link
        to="/story"
        onClick={handleLinkClick}
        className={`mobile-bottom-item ${!trailerOpen && pathname === '/story' ? 'active' : ''}`}
      >
        <Clapperboard size={18} />
        <span>{t.navStory}</span>
      </Link>

      <button
        type="button"
        className={`mobile-bottom-item ${trailerOpen ? 'active' : ''}`}
        onClick={onOpenTrailer}
      >
        <Play size={18} />
        <span>{t.navTrailer}</span>
      </button>

      <Link
        to="/shg-booking"
        onClick={handleLinkClick}
        className={`mobile-bottom-item ${!trailerOpen && pathname === '/shg-booking' ? 'active' : ''}`}
      >
        <Users size={18} />
        <span>{t.navShg}</span>
      </Link>

      <Link
        to="/admin"
        onClick={handleLinkClick}
        className={`mobile-bottom-item ${!trailerOpen && pathname === '/admin' ? 'active' : ''}`}
      >
        <ShieldCheck size={18} />
        <span>{t.navAdmin}</span>
      </Link>
    </nav>
  );
}
