import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FALLBACK_CHAPTERS = [
  {
    step: '01',
    icon: '🌾',
    titleOr: 'ଗାଁର ଝିଅ',
    titleHi: 'गाँव की बेटी',
    titleEn: 'Daughter of the Village',
    bodyOr:
      'ଗୋଟେ ଗରିବ ଆଦିବାସୀ ଗାଁରେ ଜଣେ ଦିବ୍ୟାଙ୍ଗ ମହିଳା ରହନ୍ତି। ଚାଲିବାରେ କଷ୍ଟ, ଲୋକଙ୍କ ଦୟା, ଘରେ ଗରିବୀ — ତଥାପି ତାଙ୍କ ଆଖିରେ ବଡ଼ ସ୍ବପ୍ନ।',
    bodyHi: 'एक गरीब आदिवासी गाँव में एक दिव्यांग महिला रहती हैं, जिनकी आँखों में बड़ा सपना है।',
    bodyEn: 'In a tribal village lives a differently-abled woman determined never to give up.',
  },
  {
    step: '02',
    icon: '🤱',
    titleOr: 'ମାଆର ଆଶୀର୍ବାଦ',
    titleHi: 'माँ का आशीर्वाद',
    titleEn: "Mother's Blessing",
    bodyOr: 'ମାଆ କହନ୍ତି — “ତୁ ଦିବ୍ୟାଙ୍ଗ ନୁହେଁ, ତୁ ଦିବ୍ୟ ଶକ୍ତି।”',
    bodyHi: 'माँ कहती हैं — “तू दिव्यांग नहीं, तू दिव्य शक्ति है।”',
    bodyEn: 'Her mother says: “You are not disabled, you are Divine Shakti.”',
  },
  {
    step: '03',
    icon: '✨',
    titleOr: 'ମିଶନ୍ ଶକ୍ତିର ଆଲୋକ',
    titleHi: 'मिशन शक्ति का उजाला',
    titleEn: 'Light of Mission Shakti',
    bodyOr: 'SHG ଗ୍ରୁପ୍, ଟ୍ରେନିଂ, ସିଲାଇ, ଚାଷ ଆଉ ଛୋଟ ବ୍ୟବସାୟ ତାଙ୍କୁ ପ୍ରଥମ ଥର ସ୍ବାବଲମ୍ବୀ କରେ।',
    bodyHi: 'SHG समूह और प्रशिक्षण से वह पहली बार आत्मनिर्भर बनती हैं।',
    bodyEn: 'Joining an SHG gives her skills, micro-enterprise, and dignity.',
  },
  {
    step: '04',
    icon: '🌺',
    titleOr: 'ସ୍ବପ୍ନ ପୂରଣ',
    titleHi: 'सपने पूरे हुए',
    titleEn: 'Dreams Fulfilled',
    bodyOr: 'ଗରିବରୁ ସ୍ବାବଲମ୍ବୀ — ଏ କାହାଣୀ ଓଡ଼ିଶାର 15 ଲକ୍ଷ ମିଶନ୍ ଶକ୍ତି ମାଆଙ୍କର।',
    bodyHi: 'यह कहानी ओडिशा की 15 लाख मिशन शक्ति माताओं की है।',
    bodyEn: 'The inspiring journey of 15 lakh Mission Shakti mothers of Odisha.',
  },
];

export function StoryJourney() {
  const { lang, t } = useLanguage();
  const { movie } = useAuth();
  const chapters = movie?.storyChapters?.length ? movie.storyChapters : FALLBACK_CHAPTERS;

  const pick = (item, key) => {
    const suffix = lang === 'hi' ? 'Hi' : lang === 'en' ? 'En' : 'Or';
    return item[`${key}${suffix}`] || item[`${key}Or`];
  };

  return (
    <section id="story" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">{t.storyEyebrow}</div>
          <h2 className="section-title">{t.storyHeading}</h2>
        </div>

        <div className="story-grid">
          {chapters.map((ch) => (
            <article key={ch.step} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    color: 'var(--crimson-600)',
                    fontSize: '1.25rem',
                  }}
                >
                  {ch.step}
                </span>
                <span style={{ fontSize: '1.6rem' }}>{ch.icon}</span>
              </div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--bg-maroon)', fontSize: '1.1rem' }}>
                {pick(ch, 'title')}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                {pick(ch, 'body')}
              </p>
            </article>
          ))}
        </div>

        <div className="quote-banner">
          {t.quoteText}
          <div
            style={{
              fontSize: '0.82rem',
              color: 'var(--gold-400)',
              marginTop: 8,
              letterSpacing: '0.12em',
            }}
          >
            MISSION SHAKTI RA MAA • ମିଶନ୍ ଶକ୍ତି ର ମା
          </div>
        </div>
      </div>
    </section>
  );
}
