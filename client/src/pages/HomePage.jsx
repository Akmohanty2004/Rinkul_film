import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clapperboard, Compass, Heart, Ticket, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { IkatDivider } from '../components/IkatDivider.jsx';
import { HeroSection } from '../components/HeroSection.jsx';

export function HomePage({ onOpenTrailer, onOpenPay }) {
  const { t } = useLanguage();

  const sectionCards = [
    {
      path: '/pass',
      icon: Ticket,
      title: t.navPass,
      heading: t.offerHeading,
      desc: t.priceUnit,
    },
    {
      path: '/story',
      icon: Clapperboard,
      title: t.navStory,
      heading: t.storyHeading,
      desc: t.storyEyebrow,
    },
    {
      path: '/why-watch',
      icon: Heart,
      title: t.navWhyWatch,
      heading: t.whyHeading,
      desc: t.whyEyebrow,
    },
    {
      path: '/cast',
      icon: Users,
      title: t.navCast,
      heading: t.castHeading,
      desc: t.castEyebrow,
    },
    {
      path: '/how-to-watch',
      icon: BookOpen,
      title: t.navHowToWatch,
      heading: t.stepsHeading,
      desc: t.stepsEyebrow,
    },
    {
      path: '/shg-booking',
      icon: Compass,
      title: t.navShg,
      heading: t.shgHeading,
      desc: t.shgSubtitle,
    },
  ];

  return (
    <main id="top">
      <HeroSection
        onOpenTrailer={onOpenTrailer}
        onWatchOrPay={() => onOpenPay('INDIVIDUAL_PPV')}
      />
      <IkatDivider />

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div className="eyebrow">{t.exploreEyebrow}</div>
            <h2 className="section-title">{t.exploreHeading}</h2>
          </div>

          <div className="explore-sections-grid">
            {sectionCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.path} to={card.path} className="card explore-section-card">
                  <div className="explore-section-top">
                    <span className="explore-section-badge">
                      <Icon size={18} />
                      <span>{card.title}</span>
                    </span>
                  </div>
                  <h3 className="explore-section-title">{card.heading}</h3>
                  <p className="explore-section-desc">{card.desc}</p>
                  <span className="explore-section-cta">{t.exploreOpenBtn}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
