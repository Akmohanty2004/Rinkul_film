import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FALLBACK_CAST = [
  { initial: 'A', nameOr: 'ଆଶ୍ରୁମୋଚନ ମହାନ୍ତି', nameEn: 'Ashrumochan Mohanty', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
  { initial: 'B', nameOr: 'ବ୍ରଜ ସିଂହ', nameEn: 'Brajo Singh', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
  { initial: 'I', nameOr: 'ଇଶା ବେବର୍ତ୍ତା', nameEn: 'Isha Bebarta', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
  { initial: 'M', nameOr: 'ମୁନ୍ନା ମୋଦି', nameEn: 'Munna Modi', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
  { initial: 'C', nameOr: 'ଚକ୍ରଧର ହେମ୍ବ୍ରମ୍', nameEn: 'Chakradhar Hembram', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
  { initial: 'R', nameOr: 'ରାଣୀ ଦେଓଗମ୍', nameEn: 'Rani Deogam', roleOr: 'ମୁଖ୍ୟ କଳାକାର', roleHi: 'मुख्य कलाकार', roleEn: 'Lead Cast' },
];

const FALLBACK_CREW = [
  { labelOr: 'ପ୍ରଯୋଜକ', labelHi: 'निर्माता', labelEn: 'Producer', value: 'Anju Mohanta & Team (ଅଞ୍ଜୁ ମହାନ୍ତ)' },
  { labelOr: 'କାହାଣୀ / ସଂଳାପ / ଗୀତ / ନିର୍ଦ୍ଦେଶନା', labelHi: 'कहानी / संवाद / गीत / निर्देशन', labelEn: 'Story, Dialogue, Lyrics, Screenplay & Direction', value: 'Nirmal Mohanta (ନିର୍ମଳ ମହାନ୍ତ)' },
  { labelOr: 'ସଙ୍ଗୀତ', labelHi: 'संगीत', labelEn: 'Music', value: 'Shantunu Mallick (ଶାନ୍ତନୁ ମଲ୍ଲିକ)' },
];

export function CastAndCrew() {
  const { lang, t } = useLanguage();
  const { movie } = useAuth();

  const cast = movie?.cast?.length ? movie.cast : FALLBACK_CAST;
  const crew = movie?.crew?.length ? movie.crew : FALLBACK_CREW;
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
