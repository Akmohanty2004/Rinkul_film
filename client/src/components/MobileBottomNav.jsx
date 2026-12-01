import React from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Home, Play, ShieldCheck, Users } from 'lucide-react';

export function MobileBottomNav({ onOpenTrailer }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <a href="/#top" className="mobile-bottom-item active">
        <Home size={18} />
        <span>ଘର</span>
      </a>
      <a href="/#story" className="mobile-bottom-item">
        <Clapperboard size={18} />
        <span>Kahani</span>
      </a>
      <button type="button" className="mobile-bottom-item" onClick={onOpenTrailer}>
        <Play size={18} />
        <span>Trailer</span>
      </button>
      <a href="/#shg-booking" className="mobile-bottom-item">
        <Users size={18} />
        <span>SHG Booking</span>
      </a>
      <Link to="/admin" className="mobile-bottom-item">
        <ShieldCheck size={18} />
        <span>Admin</span>
      </Link>
    </nav>
  );
}
