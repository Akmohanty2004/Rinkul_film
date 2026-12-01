import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FALLBACK_WHY_WATCH = [
  {
    icon: '❤️',
    titleOr: 'ଆପଣଙ୍କ ନିଜ କାହାଣୀ',
    titleHi: 'आपकी अपनी कहानी',
    titleEn: 'Your Own Story',
    bodyOr: 'ଏହା ଆମ ଗାଁ, ଆମ ମାଆ, ଆମ ଝିଅଙ୍କ କାହାଣୀ। ପ୍ରତି ଦୃଶ୍ୟରେ ଆପଣ ନିଜକୁ ଦେଖିବେ।',
    bodyHi: 'यह हमारे गाँव, हमारी माँ और बेटियों की कहानी है। हर दृश्य में आप अपनों को देखेंगे।',
    bodyEn: 'A heartfelt reflection of our villages, mothers, and daughters in every frame.',
  },
  {
    icon: '🌱',
    titleOr: 'ମିଶନ୍ ଶକ୍ତିରୁ ଶିଖିବା',
    titleHi: 'मिशन शक्ति से सीख',
    titleEn: 'Learn from Mission Shakti',
    bodyOr: 'SHG, ଟ୍ରେନିଂ ଆଉ ଛୋଟ ବ୍ୟବସାୟ — କେମିତି ଗୋଟେ ଯୋଜନା ଜୀବନ ବଦଳାଇ ଦିଏ, ଏହା ଦେଖିବେ।',
    bodyHi: 'SHG, प्रशिक्षण और छोटा व्यवसाय — कैसे एक पहल जीवन बदल देती है, यह देखें।',
    bodyEn: 'Witness how SHG solidarity, skill training, and micro-business transform families.',
  },
  {
    icon: '👩👧',
    titleOr: 'ଝିଅ / ମାଆଙ୍କୁ ପ୍ରେରଣା',
    titleHi: 'बेटी और माँ को प्रेरणा',
    titleEn: 'Inspiration for Mothers & Daughters',
    bodyOr: 'ଏହି ଫିଲ୍ମ ଝିଅମାନଙ୍କୁ ସାହସ ଆଉ ମାଆମାନଙ୍କୁ ଗର୍ବ ଦେବ। ଏକାଠି ବସି ଦେଖନ୍ତୁ।',
    bodyHi: 'यह फिल्म बेटियों को साहस और माताओं को गर्व देगी। परिवार के साथ देखें।',
    bodyEn: 'Gives courage to daughters and pride to mothers—made to watch together.',
  },
];

export function WhyWatchSection() {
  const { lang, t } = useLanguage();
  const { movie } = useAuth();
  const items = movie?.whyWatch?.length ? movie.whyWatch : FALLBACK_WHY_WATCH;
  const suffix = lang === 'hi' ? 'Hi' : lang === 'en' ? 'En' : 'Or';

  return (
    <section id="why-watch" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">{t.whyEyebrow}</div>
          <h2 className="section-title">{t.whyHeading}</h2>
        </div>

        <div className="why-grid">
          {items.map((item, idx) => (
            <div key={item.titleEn || idx} className="card">
              <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>{item.icon}</div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--bg-maroon)', fontSize: '1.08rem' }}>
                {item[`title${suffix}`] || item.titleOr}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                {item[`body${suffix}`] || item.bodyOr}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
