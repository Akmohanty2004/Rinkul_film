import React, { useEffect, useState } from 'react';
import { MapPin, Search, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { ODISHA_DISTRICTS } from '../constants/odishaDistricts.js';

const FEATURED_PILLS = [
  'All',
  'Balasore',
  'Mayurbhanj',
  'Keonjhar',
  'Sundargarh',
  'Koraput',
  'Ganjam',
  'Cuttack',
  'Sambalpur',
  'Khordha',
  'Puri',
];

export function ShgBookingSection({ initialCenters = [], onPayGroupBooking }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [district, setDistrict] = useState('All');
  const [query, setQuery] = useState('');
  const [centers, setCenters] = useState(initialCenters);
  const [loadingList, setLoadingList] = useState(false);

  const [form, setForm] = useState({
    groupName: '',
    village: '',
    block: '',
    district: 'Balasore',
    leaderName: '',
    mobile: user?.phone || '',
    womenCount: 20,
    showDate: '',
    venue: 'Gaon School',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ error: '', info: '' });

  useEffect(() => {
    if (user?.phone && !form.mobile) {
      setForm((prev) => ({ ...prev, mobile: user.phone }));
    }
  }, [user, form.mobile]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (district !== 'All') params.set('district', district);
        if (query.trim()) params.set('q', query.trim());
        const res = await apiFetch(`/api/shg/centers?${params.toString()}`);
        if (active) setCenters(res.centers || []);
      } catch {
        // retain previous list
      } finally {
        if (active) setLoadingList(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [district, query]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', info: '' });
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/shg/bookings', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setFeedback({
        error: '',
        info: 'SHG Booking saved in database! Opening ₹100 Group Screening UPI checkout...',
      });
      onPayGroupBooking(res.booking);
    } catch (err) {
      setFeedback({ error: err.message, info: '' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="shg-booking" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">{t.shgEyebrow}</div>
          <h2 className="section-title">{t.shgHeading}</h2>
          <p className="section-subtitle">{t.shgSubtitle}</p>
        </div>

        <div className="shg-toolbar">
          <div style={{ position: 'relative', flex: '1 1 250px', maxWidth: 360 }}>
            <Search
              size={16}
              color="#7f6a60"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder={t.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ flex: '0 1 240px' }}>
            <select
              aria-label="Filter by any Odisha District (All 30)"
              className="input"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            >
              <option value="All">All 30 Odisha Districts</option>
              {ODISHA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: '0.86rem', color: 'var(--bg-maroon)', fontWeight: 700 }}>
            {loadingList ? 'Loading...' : `${centers.length} SHG Groups`}
          </span>
        </div>

        <div className="district-pills">
          {FEATURED_PILLS.map((dist) => (
            <button
              key={dist}
              type="button"
              className={`district-pill ${district === dist ? 'active' : ''}`}
              onClick={() => setDistrict(dist)}
            >
              {dist === 'All' ? t.allDistricts : dist}
            </button>
          ))}
        </div>

        <div className="shg-layout">
          <div>
            {centers.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 28 }}>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                  No scheduled SHG screening in <strong>{district}</strong> yet. Use the form to
                  register your village SHG screening!
                </p>
              </div>
            ) : (
              <div className="shg-cards">
                {centers.map((c) => (
                  <div key={c._id || `${c.groupName}-${c.district}`} className="card" style={{ padding: 18 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <strong style={{ color: 'var(--text-dark)' }}>{c.groupName}</strong>
                      <span
                        className={`status-badge ${
                          c.statusTag === 'FILLING_FAST' ? 'danger' : 'paid'
                        }`}
                      >
                        {c.statusTag === 'FILLING_FAST'
                          ? 'Filling Fast'
                          : c.statusTag === 'BOOKED'
                            ? 'Confirmed'
                            : 'Open'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                      <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {c.village}, {c.block ? `${c.block}, ` : ''}
                      {c.district}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                      <Users size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {c.womenCount} Mahila • {c.showDate} • {c.venue}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--crimson-600)', fontWeight: 800 }}>
                      ₹100 Group Screening Pass
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form className="card" onSubmit={handleSubmit}>
            <h3 style={{ margin: '0 0 14px', color: 'var(--bg-maroon)' }}>{t.bookingFormTitle}</h3>
            <div className="form-grid">
              <div>
                <label className="field-label" htmlFor="shg-group-name">
                  SHG Group Name *
                </label>
                <input
                  id="shg-group-name"
                  className="input"
                  required
                  placeholder="e.g. Maa Tarini SHG"
                  value={form.groupName}
                  onChange={(e) => setForm({ ...form, groupName: e.target.value })}
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="shg-village">
                    Gaon / Village *
                  </label>
                  <input
                    id="shg-village"
                    className="input"
                    required
                    placeholder="Village name"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="shg-block">
                    Block
                  </label>
                  <input
                    id="shg-block"
                    className="input"
                    placeholder="Block name"
                    value={form.block}
                    onChange={(e) => setForm({ ...form, block: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="shg-district">
                    District * (All 30 Odisha Districts)
                  </label>
                  <select
                    id="shg-district"
                    className="input"
                    required
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                  >
                    {ODISHA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="shg-venue">
                    Screening Venue
                  </label>
                  <select
                    id="shg-venue"
                    className="input"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  >
                    {['Gaon School', 'Panchayat Ghar', 'Mandir Prangan', 'Home', 'Community Hall'].map(
                      (v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="shg-leader">
                  Sarpanch / Group Leader Name *
                </label>
                <input
                  id="shg-leader"
                  className="input"
                  required
                  placeholder="Leader full name"
                  value={form.leaderName}
                  onChange={(e) => setForm({ ...form, leaderName: e.target.value })}
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="shg-mobile">
                    10-Digit Mobile *
                  </label>
                  <input
                    id="shg-mobile"
                    className="input"
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="shg-women">
                    Mahila Count
                  </label>
                  <input
                    id="shg-women"
                    className="input"
                    type="number"
                    min={5}
                    max={500}
                    value={form.womenCount}
                    onChange={(e) => setForm({ ...form, womenCount: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="shg-date">
                  Show Date *
                </label>
                <input
                  id="shg-date"
                  className="input"
                  type="date"
                  required
                  value={form.showDate}
                  onChange={(e) => setForm({ ...form, showDate: e.target.value })}
                />
              </div>
            </div>

            {feedback.error && (
              <p style={{ color: '#b91c1c', fontSize: '0.86rem', margin: '10px 0 0', fontWeight: 600 }}>
                {feedback.error}
              </p>
            )}
            {feedback.info && (
              <p style={{ color: '#047857', fontSize: '0.86rem', margin: '10px 0 0', fontWeight: 600 }}>
                {feedback.info}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', marginTop: 14 }}
            >
              {submitting ? 'Saving Booking...' : t.bookGroupBtn}
            </button>

            <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--text-soft)' }}>
              Online group streaming pass only — no downloads permitted.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
