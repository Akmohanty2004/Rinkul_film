import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, RefreshCw, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { BRAND_LOGO_URL, BrandLogo } from './BrandLogo.jsx';

function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      window.setTimeout(() => resolve(Boolean(window.Razorpay)), 3500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutModal({
  open,
  orderType = 'INDIVIDUAL_PPV',
  shgBooking = null,
  onClose,
}) {
  const navigate = useNavigate();
  const { user, movie, refreshSession, refreshMovieStats } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingPay, setProcessingPay] = useState(false);
  const [selectedUpi, setSelectedUpi] = useState('upi');
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const displayPriceInr =
    order?.amountInr ||
    (orderType === 'SHG_GROUP_PASS'
      ? movie?.shgGroupPriceInr || 100
      : movie?.individualPriceInr || 10);

  useEffect(() => {
    if (!open) {
      setOrder(null);
      setError('');
      setLoading(false);
      setProcessingPay(false);
      setDismissedNotice(false);
      return undefined;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !processingPay) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, processingPay, onClose]);

  useEffect(() => {
    if (!open || !user) return undefined;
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
        if (active) setError(err.message || 'Unable to create payment order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, user, orderType, shgBooking, retryTick]);

  if (!open) return null;

  const launchRealRazorpay = async () => {
    if (!order || typeof window === 'undefined') return;
    setError('');
    setDismissedNotice(false);
    setProcessingPay(true);

    const ready = await loadRazorpayScript();
    if (!ready || !window.Razorpay) {
      setProcessingPay(false);
      setError('Unable to load Razorpay Checkout right now. Please check your connection and retry.');
      return;
    }

    setProcessingPay(false);
    const httpsLogoUrl =
      window.location.protocol === 'https:'
        ? `${window.location.origin}${BRAND_LOGO_URL}`
        : undefined;

    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      name: 'Rinkulraj Films',
      description:
        orderType === 'SHG_GROUP_PASS'
          ? 'Mission Shakti ra Maa — SHG Group Pass'
          : 'Mission Shakti ra Maa — One-Time Watch Pass',
      ...(httpsLogoUrl ? { image: httpsLogoUrl } : {}),
      order_id: order.razorpayOrderId,
      prefill: {
        email: user?.email || '',
      },
      theme: {
        color: '#d11d27',
      },
      modal: {
        ondismiss: () => {
          setProcessingPay(false);
          setDismissedNotice(true);
        },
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
        } catch {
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
      setError(err.message || 'Test checkout failed. Please retry.');
    } finally {
      setProcessingPay(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!processingPay) onClose();
      }}
    >
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={() => {
            if (!processingPay) onClose();
          }}
          aria-label="Close"
        >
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
          <BrandLogo className="modal-brand-logo" />
          <Ticket size={18} />
          <span>SECURE CHECKOUT</span>
        </div>

        <h3 style={{ margin: '6px 0', color: 'var(--text-dark)' }}>
          {orderType === 'SHG_GROUP_PASS'
            ? `SHG Group Screening Pass — ₹${displayPriceInr}`
            : `Mission Shakti ra Maa — ₹${displayPriceInr} Ticket`}
        </h3>
        <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          Account: <strong>{user?.maskedEmail}</strong> • One-Time Stream (No Download)
        </p>

        {loading && (
          <p style={{ color: 'var(--bg-maroon)', fontWeight: 600 }}>
            Creating server-verified Razorpay order...
          </p>
        )}

        {error && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: '#fef2f2',
              border: '1px solid #fecaca',
              marginBottom: 12,
            }}
          >
            <p style={{ color: '#b91c1c', fontSize: '0.86rem', fontWeight: 600, margin: '0 0 8px' }}>
              {error}
            </p>
            {!order && !loading && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setRetryTick((n) => n + 1)}
              >
                <RefreshCw size={14} />
                Retry Order
              </button>
            )}
          </div>
        )}

        {order && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 14,
                background: '#fdf6e7',
                border: '1px solid var(--border-warm)',
                fontSize: '0.86rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <span>Order ID</span>
                <strong style={{ color: 'var(--bg-maroon)', wordBreak: 'break-all' }}>
                  {order.razorpayOrderId}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>Payable Amount</span>
                <strong style={{ fontSize: '1.1rem', color: '#047857' }}>₹{order.amountInr}</strong>
              </div>
            </div>

            {order.providerMode === 'razorpay' ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={processingPay}
                  onClick={launchRealRazorpay}
                >
                  <ShieldCheck size={18} />
                  {processingPay
                    ? 'Verifying Payment...'
                    : `Pay ₹${order.amountInr} via Razorpay (UPI / Card / NetBanking)`}
                </button>
                {dismissedNotice && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      onClose();
                      navigate(`/payment-status/${order.razorpayOrderId}`);
                    }}
                  >
                    Already Paid via UPI? Check Order Status →
                  </button>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: '#fff7e6',
                  border: '1.5px dashed var(--gold-500)',
                  display: 'grid',
                  gap: 10,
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: 'var(--text-soft)' }}>
              <Lock size={13} />
              <span>Server-side HMAC signature & webhook verification enabled</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
