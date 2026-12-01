import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const POLICIES = {
  about: {
    title: 'About Rinkulraj Films',
    paragraphs: [
      'Rinkulraj Films is an Odia independent cinema banner dedicated to socially rooted storytelling from Odisha. Produced by Anju Mohanta & Team and written/directed by Nirmal Mohanta, our docu-drama "Mission Shakti ra Maa" celebrates the resilience and economic empowerment of Self-Help Group (SHG) mothers.',
      'This official Pay-Per-View (PPV) digital platform brings regional cinema directly to families and rural SHGs at an accessible ₹10 single-screening pass.',
    ],
  },
  contact: {
    title: 'Contact & Viewer Support',
    paragraphs: [
      'Production Banner: Rinkulraj Films (Producer: Anju Mohanta)',
      'Support Hours: Monday to Sunday, 9:00 AM – 6:00 PM IST',
      'For UPI payment reconciliation, SHG group screenings, or technical playback assistance, please share your Razorpay Order ID and registered email address via our official WhatsApp Helpdesk linked in the footer.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    paragraphs: [
      'We collect only your email address for OTP authentication, ticket linking, and payment order verification, plus optional SHG group screening venue details when you submit a booking form.',
      'All UPI, Card, and Netbanking credentials are processed directly on Razorpay’s PCI-DSS compliant checkout servers; Rinkulraj Films never stores bank PINs, UPI passwords, or card numbers.',
      'Authentication tokens are stored in secure HttpOnly cookies solely to verify your active single-device WatchPass.',
    ],
  },
  terms: {
    title: 'Terms & Anti-Piracy Policy',
    paragraphs: [
      'Each ₹10 Individual Ticket grants one (1) personal, non-transferable, stream-only viewing of "Mission Shakti ra Maa". Playback remains resumable within a 12-hour network-drop window once started and permanently locks upon completion (≥92% watched).',
      'Downloading, recording, screen capturing, redistributing, or stripping AES-128 encrypted HLS segments is strictly prohibited and violates the Copyright Act, 1957.',
      'Active streams display a traceable forensic session watermark and allow only one concurrent active session per ticket.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    paragraphs: [
      'Digital Pay-Per-View tickets (₹10 Individual / ₹100 SHG Group Pass) are non-cancellable and non-refundable once streaming playback has started.',
      'If an amount is debited from your UPI account but your WatchPass is not activated due to a network drop, our Razorpay webhook automatically reconciles or triggers an instant refund to your source UPI/bank account within 5–7 working days.',
    ],
  },
};

export function LegalPage({ pageKey }) {
  const content = POLICIES[pageKey] || POLICIES.about;

  return (
    <main className="theater-shell">
      <div className="container">
        <Link to="/" className="btn btn-outline btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} />
          Back to Home
        </Link>

        <article className="card" style={{ maxWidth: 820, padding: 34 }}>
          <h1 style={{ margin: '0 0 18px', color: 'var(--bg-maroon)' }}>{content.title}</h1>
          <div style={{ display: 'grid', gap: 14, color: 'var(--text-muted)', lineHeight: 1.75 }}>
            {content.paragraphs.map((p) => (
              <p key={p} style={{ margin: 0 }}>
                {p}
              </p>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}
