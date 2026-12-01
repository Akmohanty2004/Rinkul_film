import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function WhyWatchSection() {
  const { lang, t } = useLanguage();
  const { movie } = useAuth();
  const items = movie?.whyWatch || [];
  if (!items.length) return null;

  const suffix = lang === 'hi' ? 'Hi' : lang === 'en' ? 'En' : 'Or';

  return (
    <section className="section">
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
