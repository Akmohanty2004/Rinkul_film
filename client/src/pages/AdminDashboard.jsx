import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { apiFetch } from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ODISHA_DISTRICTS } from '../constants/odishaDistricts.js';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function AdminDashboard({ onOpenAuth, onRequestLogout }) {
  const { user, refreshSession, refreshMovieStats } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('payments'); // payments | shg | passes | users | settings
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('ALL');
  const [shgDistrictFilter, setShgDistrictFilter] = useState('All');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [isLocalhost, setIsLocalhost] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsLocalhost(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    }
  }, []);

  const [newShg, setNewShg] = useState({
    groupName: '',
    village: '',
    block: '',
    district: 'Balasore',
    leaderName: '',
    mobile: '',
    womenCount: 20,
    showDate: '',
    venue: 'Panchayat Ghar',
  });
  const [movieForm, setMovieForm] = useState({
    individualPriceInr: 10,
    shgGroupPriceInr: 100,
    communityGoalCurrent: 1230000,
    communityGoalTarget: 1500000,
    trailerYoutubeId: 'uheYhjOlJkw',
  });
  const [actionMsg, setActionMsg] = useState('');

  const loadOverview = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/admin/overview');
      setData(res);
      if (res.movie) {
        setMovieForm({
          individualPriceInr: res.movie.individualPriceInr || 10,
          shgGroupPriceInr: res.movie.shgGroupPriceInr || 100,
          communityGoalCurrent: res.movie.communityGoalCurrent || 1230000,
          communityGoalTarget: res.movie.communityGoalTarget || 1500000,
          trailerYoutubeId: res.movie.trailerYoutubeId || 'uheYhjOlJkw',
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadOverview();
    } else {
      setData(null);
      setError('');
    }
  }, [user, loadOverview]);

  const handleUpdateShg = async (id, patch) => {
    setActionMsg('');
    await apiFetch(`/api/admin/shg/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setActionMsg('SHG booking updated.');
    loadOverview();
  };

  const handleDeleteShg = async (id) => {
    setActionMsg('');
    await apiFetch(`/api/admin/shg/${id}`, { method: 'DELETE' });
    setActionMsg('SHG entry deleted.');
    loadOverview();
  };

  const handleAddShg = async (e) => {
    e.preventDefault();
    setActionMsg('');
    await apiFetch('/api/admin/shg', {
      method: 'POST',
      body: JSON.stringify({ ...newShg, isShowcase: true }),
    });
    setNewShg({
      groupName: '',
      village: '',
      block: '',
      district: 'Balasore',
      leaderName: '',
      mobile: '',
      womenCount: 20,
      showDate: '',
      venue: 'Panchayat Ghar',
    });
    setActionMsg('New Odisha SHG Screening added.');
    loadOverview();
  };

  const handlePassAction = async (id, status) => {
    setActionMsg('');
    await apiFetch(`/api/admin/passes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setActionMsg(`WatchPass updated to ${status}.`);
    loadOverview();
  };

  const handleSaveMovie = async (e) => {
    e.preventDefault();
    setActionMsg('');
    await apiFetch('/api/admin/movie', {
      method: 'PATCH',
      body: JSON.stringify(movieForm),
    });
    await refreshMovieStats();
    setActionMsg('Film pricing & community settings saved.');
    loadOverview();
  };

  const handlePasscodeUnlock = async (e) => {
    e.preventDefault();
    setUnlockError('');
    setUnlocking(true);
    try {
      await apiFetch('/api/admin/unlock', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail || user?.email || '',
          passcode: adminPasscode,
        }),
      });
      await refreshSession();
      setAdminPasscode('');
    } catch (err) {
      setUnlockError(err.message);
    } finally {
      setUnlocking(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredPayments = (data?.payments || []).filter((p) => {
    if (payFilter !== 'ALL' && p.status !== payFilter) return false;
    if (!q) return true;
    return (
      p.razorpayOrderId?.toLowerCase().includes(q) ||
      p.razorpayPaymentId?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q) ||
      (p.shgGroup || '').toLowerCase().includes(q)
    );
  });

  const filteredShg = (data?.shgBookings || []).filter((b) => {
    if (shgDistrictFilter !== 'All' && b.district !== shgDistrictFilter) return false;
    if (!q) return true;
    return (
      b.groupName?.toLowerCase().includes(q) ||
      b.village?.toLowerCase().includes(q) ||
      b.district?.toLowerCase().includes(q) ||
      (b.mobile || '').toLowerCase().includes(q) ||
      (b.leaderName || '').toLowerCase().includes(q)
    );
  });

  const filteredPasses = (data?.passes || []).filter((p) => {
    if (!q) return true;
    return (
      p.ticketCode?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q) ||
      p.orderId?.toLowerCase().includes(q)
    );
  });

  return (
    <main className="theater-shell">
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <Link to="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            Back to Home
          </Link>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {data && (
              <button type="button" className="btn btn-outline btn-sm" onClick={loadOverview}>
                <RefreshCw size={14} />
                Refresh Live Data
              </button>
            )}
            {user && onRequestLogout && (
              <button type="button" className="btn btn-outline btn-sm" onClick={onRequestLogout}>
                <LogOut size={14} />
                Logout ({user.maskedEmail})
              </button>
            )}
          </div>
        </div>

        <h1
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            color: 'var(--bg-maroon)',
            margin: '0 0 18px',
          }}
        >
          <BrandLogo className="inline-brand-logo" />
          <ShieldCheck size={26} />
          Producer Admin Panel — Rinkulraj Films
        </h1>

        {(!user || user.role !== 'admin') && (
          <div className="card" style={{ maxWidth: 580 }}>
            <h3 style={{ margin: '0 0 8px', color: 'var(--bg-maroon)' }}>
              Producer Admin Login Required
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: '0 0 16px' }}>
              {user
                ? `Logged in as ${user.maskedEmail} (Viewer). Enter Producer Admin Passcode below to unlock Admin Panel, or sign in via Email OTP with an ADMIN_EMAILS address.`
                : 'Sign in with Producer Admin Passcode or an authorized Admin Email OTP.'}
            </p>

            <form onSubmit={handlePasscodeUnlock} className="form-grid" style={{ marginBottom: 16 }}>
              <div className="form-row-2">
                <div>
                  <label className="field-label" htmlFor="admin-email">
                    Admin Email (Optional if logged in)
                  </label>
                  <input
                    id="admin-email"
                    className="input"
                    type="email"
                    placeholder={user?.email || 'admin@rinkulrajfilms.com'}
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="admin-passcode">
                    Producer Admin Passcode *
                  </label>
                  <input
                    id="admin-passcode"
                    className="input"
                    type="password"
                    required
                    placeholder="Enter Admin Passcode"
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                  />
                </div>
              </div>
              {unlockError && (
                <div style={{ color: '#b91c1c', fontSize: '0.85rem', fontWeight: 600 }}>
                  {unlockError}
                </div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={unlocking}>
                  {unlocking ? 'Unlocking...' : 'Unlock Admin Panel'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => onOpenAuth('admin')}
                >
                  Login with Admin OTP
                </button>
              </div>
            </form>

            {isLocalhost && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#fff7e6',
                  border: '1px solid var(--gold-500)',
                  fontSize: '0.82rem',
                  color: 'var(--bg-maroon)',
                }}
              >
                <strong>Local Dev Access:</strong> Use an <code>ADMIN_EMAILS</code> OTP or the{' '}
                <code>ADMIN_PASSCODE</code> configured in <code>.env</code>.
              </div>
            )}
          </div>
        )}

        {error && user?.role === 'admin' && (
          <div className="card" style={{ color: '#b91c1c', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {actionMsg && (
          <div
            className="card"
            style={{
              background: '#ecfdf5',
              borderColor: '#6ee7b7',
              color: '#065f46',
              marginBottom: 16,
              padding: '12px 16px',
              fontWeight: 700,
            }}
          >
            {actionMsg}
          </div>
        )}

        {loading && !data && <div className="card">Loading live MongoDB analytics...</div>}

        {data && (
          <>
            <div className="why-grid" style={{ marginBottom: 22 }}>
              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Total Revenue</div>
                <strong style={{ fontSize: '2rem', color: 'var(--crimson-600)' }}>
                  ₹{data.summary.totalRevenueInr}
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                  ₹10 Passes: {data.summary.individualPaidCount} • ₹100 SHG:{' '}
                  {data.summary.shgOrderPaidCount}
                </div>
              </div>

              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  Orders & Watch Passes
                </div>
                <strong style={{ fontSize: '1.5rem', color: '#047857' }}>
                  {data.summary.totalPaidOrders} Paid / {data.summary.totalPendingOrders} Pending
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                  Active: {data.summary.passesByStatus?.ACTIVE_UNUSED || 0} • Watching:{' '}
                  {data.summary.passesByStatus?.IN_PROGRESS || 0} • Consumed:{' '}
                  {data.summary.passesByStatus?.CONSUMED || 0}
                </div>
              </div>

              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  SHG Bookings & Users
                </div>
                <strong style={{ fontSize: '1.5rem', color: 'var(--bg-maroon)' }}>
                  {data.summary.shgBookingsSubmitted} Submitted ({data.summary.shgPaidCount} Paid)
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                  Pending SHG: {data.summary.shgPendingCount} • Registered Users:{' '}
                  {data.summary.totalUsers}
                </div>
              </div>
            </div>

            <div className="admin-tabs">
              {[
                { id: 'payments', label: `All Payments (${data.payments.length})` },
                { id: 'shg', label: `SHG Bookings (${data.shgBookings.length})` },
                { id: 'passes', label: `Watch Passes (${data.passes.length})` },
                { id: 'users', label: `Users (${data.users.length})` },
                { id: 'settings', label: 'Film & Price Settings' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`admin-tab ${tab === item.id ? 'active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {tab !== 'settings' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <input
                  className="input"
                  style={{ maxWidth: 360 }}
                  placeholder="Search order ID, email, ticket code, SHG, village..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {tab === 'payments' && (
                  <select
                    className="input"
                    style={{ maxWidth: 180 }}
                    value={payFilter}
                    onChange={(e) => setPayFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PAID">PAID</option>
                    <option value="CREATED">CREATED (Pending)</option>
                    <option value="FAILED">FAILED</option>
                  </select>
                )}
                {tab === 'shg' && (
                  <select
                    className="input"
                    style={{ maxWidth: 220 }}
                    value={shgDistrictFilter}
                    onChange={(e) => setShgDistrictFilter(e.target.value)}
                  >
                    <option value="All">All 30 Odisha Districts</option>
                    {ODISHA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {tab === 'payments' && (
              <div className="card admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Payment ID</th>
                      <th>Email</th>
                      <th>Type / SHG</th>
                      <th>Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <strong>{o.razorpayOrderId}</strong>
                        </td>
                        <td>{o.razorpayPaymentId}</td>
                        <td>{o.email}</td>
                        <td>
                          {o.orderType}
                          {o.shgGroup ? <div style={{ fontSize: '0.78rem' }}>{o.shgGroup}</div> : null}
                        </td>
                        <td>
                          {o.paymentMethod} ({o.providerMode})
                        </td>
                        <td>
                          <strong>₹{o.amountInr}</strong>
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              o.status === 'PAID'
                                ? 'paid'
                                : o.status === 'FAILED'
                                  ? 'danger'
                                  : 'pending'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td>{new Date(o.paidAt || o.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'shg' && (
              <div style={{ display: 'grid', gap: 20 }}>
                <div className="card admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>SHG Group</th>
                        <th>Village / District</th>
                        <th>Leader & Mobile</th>
                        <th>Mahila & Schedule</th>
                        <th>Payment</th>
                        <th>Status Tag</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredShg.map((b) => (
                        <tr key={b._id}>
                          <td>
                            <strong>{b.groupName}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
                              {b.isShowcase ? 'Featured Center' : 'Submitted Form'}
                            </div>
                          </td>
                          <td>
                            {b.village}
                            {b.block ? `, ${b.block}` : ''}
                            <div style={{ fontWeight: 700, color: 'var(--bg-maroon)' }}>
                              {b.district}
                            </div>
                          </td>
                          <td>
                            {b.leaderName || '-'}
                            <div>{b.mobile ? `+91-${b.mobile}` : '-'}</div>
                          </td>
                          <td>
                            {b.womenCount} Mahila
                            <div>
                              {b.showDate} • {b.venue}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`status-badge ${
                                b.paymentStatus === 'PAID'
                                  ? 'paid'
                                  : b.paymentStatus === 'PENDING'
                                    ? 'pending'
                                    : ''
                              }`}
                            >
                              {b.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <select
                              className="input"
                              style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                              value={b.statusTag}
                              onChange={(e) =>
                                handleUpdateShg(b._id, { statusTag: e.target.value })
                              }
                            >
                              <option value="OPEN">OPEN</option>
                              <option value="FILLING_FAST">FILLING_FAST</option>
                              <option value="BOOKED">BOOKED</option>
                            </select>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {b.paymentStatus === 'PENDING' && (
                                <button
                                  type="button"
                                  className="btn btn-gold btn-sm"
                                  onClick={() => handleUpdateShg(b._id, { paymentStatus: 'PAID' })}
                                >
                                  Mark Paid
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleDeleteShg(b._id)}
                                title="Delete SHG Entry"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <form className="card" onSubmit={handleAddShg}>
                  <h3 style={{ margin: '0 0 12px', color: 'var(--bg-maroon)' }}>
                    <Plus size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Add Official SHG Screening Center (Any of 30 Districts)
                  </h3>
                  <div className="form-row-2">
                    <input
                      className="input"
                      required
                      placeholder="SHG Group Name *"
                      value={newShg.groupName}
                      onChange={(e) => setNewShg({ ...newShg, groupName: e.target.value })}
                    />
                    <input
                      className="input"
                      required
                      placeholder="Village *"
                      value={newShg.village}
                      onChange={(e) => setNewShg({ ...newShg, village: e.target.value })}
                    />
                    <input
                      className="input"
                      placeholder="Block"
                      value={newShg.block}
                      onChange={(e) => setNewShg({ ...newShg, block: e.target.value })}
                    />
                    <select
                      className="input"
                      value={newShg.district}
                      onChange={(e) => setNewShg({ ...newShg, district: e.target.value })}
                    >
                      {ODISHA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      required
                      placeholder="Show Date (e.g. 15 Mar) *"
                      value={newShg.showDate}
                      onChange={(e) => setNewShg({ ...newShg, showDate: e.target.value })}
                    />
                    <select
                      className="input"
                      value={newShg.venue}
                      onChange={(e) => setNewShg({ ...newShg, venue: e.target.value })}
                    >
                      {['Panchayat Ghar', 'Gaon School', 'Mandir Prangan', 'Community Hall'].map(
                        (v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                    Add Screening Center
                  </button>
                </form>
              </div>
            )}

            {tab === 'passes' && (
              <div className="card admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Ticket Code</th>
                      <th>Email</th>
                      <th>Type</th>
                      <th>Order ID</th>
                      <th>Watched %</th>
                      <th>Status</th>
                      <th>Admin Control</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPasses.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.ticketCode}</strong>
                        </td>
                        <td>{p.email}</td>
                        <td>{p.passType}</td>
                        <td>{p.orderId}</td>
                        <td>{p.maxWatchedPercent}%</td>
                        <td>
                          <span
                            className={`status-badge ${
                              p.status === 'CONSUMED' || p.status === 'REVOKED'
                                ? 'danger'
                                : p.status === 'IN_PROGRESS'
                                  ? 'pending'
                                  : 'paid'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handlePassAction(p.id, 'ACTIVE_UNUSED')}
                            >
                              Reset Pass
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handlePassAction(p.id, 'REVOKED')}
                            >
                              Revoke
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'users' && (
              <div className="card admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Language</th>
                      <th>Role</th>
                      <th>Last Login</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.email}</strong>
                        </td>
                        <td>{u.preferredLang}</td>
                        <td>{u.role}</td>
                        <td>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '-'}</td>
                        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'settings' && (
              <form className="card" style={{ maxWidth: 640 }} onSubmit={handleSaveMovie}>
                <h3 style={{ margin: '0 0 14px', color: 'var(--bg-maroon)' }}>
                  Dynamic Pricing & Film Controls
                </h3>
                <div className="form-grid">
                  <div className="form-row-2">
                    <div>
                      <label className="field-label" htmlFor="set-ind-price">
                        Individual Ticket Price (₹)
                      </label>
                      <input
                        id="set-ind-price"
                        className="input"
                        type="number"
                        min={1}
                        value={movieForm.individualPriceInr}
                        onChange={(e) =>
                          setMovieForm({ ...movieForm, individualPriceInr: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="set-shg-price">
                        SHG Group Price (₹)
                      </label>
                      <input
                        id="set-shg-price"
                        className="input"
                        type="number"
                        min={1}
                        value={movieForm.shgGroupPriceInr}
                        onChange={(e) =>
                          setMovieForm({ ...movieForm, shgGroupPriceInr: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div>
                      <label className="field-label" htmlFor="set-goal-cur">
                        Community Goal Current
                      </label>
                      <input
                        id="set-goal-cur"
                        className="input"
                        type="number"
                        value={movieForm.communityGoalCurrent}
                        onChange={(e) =>
                          setMovieForm({
                            ...movieForm,
                            communityGoalCurrent: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="set-goal-tgt">
                        Community Goal Target
                      </label>
                      <input
                        id="set-goal-tgt"
                        className="input"
                        type="number"
                        value={movieForm.communityGoalTarget}
                        onChange={(e) =>
                          setMovieForm({ ...movieForm, communityGoalTarget: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="set-yt">
                      Trailer YouTube ID
                    </label>
                    <input
                      id="set-yt"
                      className="input"
                      value={movieForm.trailerYoutubeId}
                      onChange={(e) =>
                        setMovieForm({ ...movieForm, trailerYoutubeId: e.target.value })
                      }
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
                  Save Film Settings
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
