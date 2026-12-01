import React, { useEffect, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export function AudioGuideBar() {
  const { lang, t } = useLanguage();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lang]);

  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(t.audioScript);
    utterance.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    utterance.rate = 0.94;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="audio-guide-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="audio-icon-circle">
          {speaking ? <Square size={18} /> : <Volume2 size={20} />}
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: '0.98rem', color: 'var(--bg-maroon)' }}>
              {t.listenAudio}
            </strong>
            <div className={`eq-bars ${speaking ? 'playing' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{t.audioPrompt}</span>
        </div>
      </div>

      <button type="button" className="btn btn-gold btn-sm" onClick={toggleSpeech}>
        {speaking ? <Square size={14} /> : <Volume2 size={15} />}
        {speaking ? t.stopAudio : t.listenAudio}
      </button>
    </div>
  );
}
