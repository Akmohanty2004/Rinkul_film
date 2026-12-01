import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Play } from 'lucide-react';
import { apiFetch } from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function PaymentStatusPage() {
  const { orderId } = useParams();
  const { refreshSession } = useAuth();
  const [statusData, setStatusData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let attempts = 0;

    const poll = async () => {
      try {
        const res = await apiFetch(`/api/payments/order-status/${orderId}`);
        if (!active) return;
        setStatusData(res);
        if (res.status === 'PAID') {
          refreshSession();
          return;
        }
        attempts += 1;
        if (attempts < 12) {
          window.setTimeout(poll, 2500);
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    };

    poll();
    return () => {
      active = false;
    };
  }, [orderId, refreshSession]);

  return (
    <main className="theater-shell">
      <div className="container">
        <div className="card" style={{ maxWidth: 540, margin: '40px auto', textAlign: 'center', padding: 34 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            <BrandLogo className="ticket-brand-logo" />
          </div>
          {error ? (
            <>
              <h2 style={{ color: '#b91c1c' }}>Unable to Fetch Order</h2>
              <p style={{ color: 'var(--text-muted)' }}>{error}</p>
              <Link to="/" className="btn btn-outline">
                Return Home
              </Link>
            </>
          ) : statusData?.status === 'PAID' ? (
            <>
              <CheckCircle2 size={46} color="#0e8a5f" style={{ marginBottom: 12 }} />
              <h2 style={{ margin: '0 0 8px', color: 'var(--bg-maroon)' }}>Payment Confirmed!</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
                Ticket <strong>{statusData.watchPass?.ticketCode}</strong> is now active for your
                one-time streaming screening.
              </p>
              <Link to="/watch" className="btn btn-primary">
                <Play size={18} />
                Start Watching Film
              </Link>
            </>
          ) : (
            <>
              <Clock size={42} color="#c86d0a" style={{ marginBottom: 12 }} />
              <h2 style={{ margin: '0 0 8px', color: 'var(--bg-maroon)' }}>Confirming UPI Payment...</h2>
              <p style={{ color: 'var(--text-muted)' }}>
                Waiting for Razorpay webhook confirmation for order <strong>{orderId}</strong>.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
