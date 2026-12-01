import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function CastAndCrew() {
  const { lang, t } = useLanguage();
  const { movie } = useAuth();

  const cast = movie?.cast || [];
  const crew = movie?.crew || [];
  const suffix = lang === 'hi' ? 'Hi' : lang === 'en' ? 'En' : 'Or';

  return (
    <section id="cast" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">{t.castEyebrow}</div>
          <h2 className="section-title">{t.castHeading}</h2>
        </div>

        <div className="cast-grid">
          {cast.map((actor) => (
            <div
              key={actor.nameEn}
              className="card"
              style={{ display: 'flex', alignItems: 'center', gap: 14 }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, var(--crimson-500), var(--amber-600))',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.2rem',
                  color: '#fff',
                  flexShrink: 0,
                }}
              >
                {actor.initial}
              </div>
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--crimson-600)', fontWeight: 700 }}>
                  {actor[`role${suffix}`] || actor.roleOr}
                </div>
                <strong style={{ display: 'block', fontSize: '1.02rem', color: 'var(--text-dark)' }}>
                  {actor.nameOr}
                </strong>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {actor.nameEn}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="crew-grid">
          {crew.map((credit) => (
            <div
              key={credit.labelEn}
              className="card"
              style={{ padding: '16px 20px', background: '#fffcf5' }}
            >
              <div style={{ fontSize: '0.78rem', color: 'var(--crimson-600)', fontWeight: 700 }}>
                {credit[`label${suffix}`] || credit.labelOr}
              </div>
              <div style={{ marginTop: 4, fontWeight: 700, color: 'var(--text-dark)' }}>
                {credit.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
