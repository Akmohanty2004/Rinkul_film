import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

export function CheckoutModal({
  open,
  orderType = 'INDIVIDUAL_PPV',
  shgBooking = null,
  onClose,
}) {
  const navigate = useNavigate();
  const { user, refreshSession, refreshMovieStats } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingPay, setProcessingPay] = useState(false);
  const [selectedUpi, setSelectedUpi] = useState('upi');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    setOrder(null);
    setError('');
    setLoading(true);

    apiFetch('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({
        orderType,
        shgBookingId: shgBooking?.id || null,
      }),
    })
      .then((res) => {
        if (active) setOrder(res.order);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, user, orderType, shgBooking]);

  if (!open) return null;

  const launchRealRazorpay = () => {
    if (!order || typeof window === 'undefined' || !window.Razorpay) {
      setError('Razorpay script is still loading. Please retry in a second.');
      return;
    }

    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      name: 'Rinkulraj Films',
      description:
        orderType === 'SHG_GROUP_PASS'
          ? 'Mission Shakti ra Maa — SHG Group Pass'
          : 'Mission Shakti ra Maa — One-Time Watch Pass',
      image: '/assets/mission-shakti-ra-maa-poster.jpg',
      order_id: order.razorpayOrderId,
      prefill: {
        email: user.email,
      },
      method: {
        upi: true,
      },
      theme: {
        color: '#d11d27',
      },
      handler: async (response) => {
        setProcessingPay(true);
        try {
          await apiFetch('/api/payments/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentMethod: 'upi',
            }),
          });
          await Promise.all([refreshSession(), refreshMovieStats()]);
          onClose();
          navigate('/watch');
        } catch (err) {
          onClose();
          navigate(`/payment-status/${order.razorpayOrderId}`);
        } finally {
          setProcessingPay(false);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      setError(resp?.error?.description || 'Payment failed. Please retry.');
    });

    rzp.open();
  };

  const completeSimulatorPayment = async () => {
    if (!order) return;
    setProcessingPay(true);
    setError('');
    try {
      await apiFetch('/api/payments/simulate-checkout', {
        method: 'POST',
        body: JSON.stringify({
          razorpay_order_id: order.razorpayOrderId,
          paymentMethod: selectedUpi,
        }),
      });
      await Promise.all([refreshSession(), refreshMovieStats()]);
      onClose();
      navigate('/watch');
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingPay(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--bg-maroon)',
            fontWeight: 800,
          }}
        >
          <Ticket size={19} />
          <span>SECURE CHECKOUT</span>
        </div>

        <h3 style={{ margin: '6px 0', color: 'var(--text-dark)' }}>
          {orderType === 'SHG_GROUP_PASS'
            ? 'SHG Group Screening Pass — ₹100'
            : 'Mission Shakti ra Maa — ₹10 Ticket'}
        </h3>
        <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          Account: <strong>{user?.maskedEmail}</strong> • One-Time Stream (No Download)
        </p>

        {loading && (
          <p style={{ color: 'var(--bg-maroon)', fontWeight: 600 }}>
            Creating server-verified Razorpay order...
          </p>
        )}
        {error && <p style={{ color: '#b91c1c', fontSize: '0.88rem', fontWeight: 600 }}>{error}</p>}

        {order && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: '#fdf6e7',
                border: '1px solid var(--border-warm)',
                fontSize: '0.88rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span>Order ID</span>
                <strong style={{ color: 'var(--bg-maroon)' }}>{order.razorpayOrderId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Payable Amount</span>
                <strong style={{ fontSize: '1.1rem', color: '#047857' }}>₹{order.amountInr}</strong>
              </div>
            </div>

            {order.providerMode === 'razorpay' ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={processingPay}
                onClick={launchRealRazorpay}
              >
                <ShieldCheck size={18} />
                {processingPay ? 'Verifying Payment...' : `Pay ₹${order.amountInr} via Razorpay UPI`}
              </button>
            ) : (
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: '#fff7e6',
                  border: '1.5px dashed var(--gold-500)',
                  display: 'grid',
                  gap: 12,
                }}
              >
                <div style={{ fontSize: '0.82rem', color: 'var(--bg-maroon)', fontWeight: 700 }}>
                  Local Test Gateway Mode (Add Razorpay Keys in .env for Live UPI)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {[
                    { id: 'upi', label: 'PhonePe / GPay UPI' },
                    { id: 'card', label: 'Debit Card' },
                    { id: 'netbanking', label: 'NetBanking' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`district-pill ${selectedUpi === m.id ? 'active' : ''}`}
                      onClick={() => setSelectedUpi(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={processingPay}
                  onClick={completeSimulatorPayment}
                >
                  <CheckCircle2 size={17} />
                  {processingPay
                    ? 'Issuing Watch Pass...'
                    : `Complete HMAC-Verified Test Payment ₹${order.amountInr}`}
                </button>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-soft)' }}>
              <Lock size={13} />
              <span>Server-side HMAC signature & webhook verification enabled</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
