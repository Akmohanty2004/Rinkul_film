import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clapperboard,
  Compass,
  Heart,
  Home,
  Ticket,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export const SECTION_ROUTES = [
  { path: '/', labelKey: 'navHome', icon: Home },
  { path: '/pass', labelKey: 'navPass', icon: Ticket },
  { path: '/story', labelKey: 'navStory', icon: Clapperboard },
  { path: '/why-watch', labelKey: 'navWhyWatch', icon: Heart },
  { path: '/cast', labelKey: 'navCast', icon: Users },
  { path: '/how-to-watch', labelKey: 'navHowToWatch', icon: BookOpen },
  { path: '/shg-booking', labelKey: 'navShg', icon: Compass },
];

export function SectionNavTabs() {
  const { t } = useLanguage();

  return (
    <div className="section-tabs-bar">
      <div className="container">
        <nav className="section-tabs-track" aria-label="Film Sections">
          {SECTION_ROUTES.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `section-tab-pill ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={15} />
                <span>{t[item.labelKey]}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function SectionPageLayout({ currentPath, children }) {
  const { t } = useLanguage();
  const idx = SECTION_ROUTES.findIndex((item) => item.path === currentPath);
  const prevItem = idx > 0 ? SECTION_ROUTES[idx - 1] : SECTION_ROUTES[0];
  const nextItem =
    idx >= 0 && idx < SECTION_ROUTES.length - 1 ? SECTION_ROUTES[idx + 1] : null;

  return (
    <main className="section-page-shell">
      <SectionNavTabs />

      <div className="section-page-body">{children}</div>

      <div className="container">
        <div className="section-pager">
          <Link to={prevItem.path} className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            <span>
              {t.prevPage}: {t[prevItem.labelKey]}
            </span>
          </Link>

          {nextItem ? (
            <Link to={nextItem.path} className="btn btn-primary btn-sm">
              <span>
                {t.nextPage}: {t[nextItem.labelKey]}
              </span>
              <ArrowRight size={15} />
            </Link>
          ) : (
            <Link to="/" className="btn btn-outline btn-sm">
              <Home size={15} />
              <span>{t.backHome}</span>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
