import React, { useCallback, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { OpeningReveal } from './components/OpeningReveal.jsx';
import { Navbar } from './components/Navbar.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { TrailerModal } from './components/TrailerModal.jsx';
import { OtpLoginModal } from './components/OtpLoginModal.jsx';
import { CheckoutModal } from './components/CheckoutModal.jsx';
import { Footer } from './components/Footer.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { WatchPage } from './pages/WatchPage.jsx';
import { PaymentStatusPage } from './pages/PaymentStatusPage.jsx';
import { LegalPage } from './pages/LegalPages.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';

function AppShell({ initialData }) {
  const navigate = useNavigate();
  const { user, movie } = useAuth();
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // { type: 'pay' | 'watch', orderType, shgBooking }
  const [checkoutState, setCheckoutState] = useState({
    open: false,
    orderType: 'INDIVIDUAL_PPV',
    shgBooking: null,
  });

  const handleOpenAuth = useCallback((intent = 'pay') => {
    setPendingAction({ type: intent, orderType: 'INDIVIDUAL_PPV', shgBooking: null });
    setAuthModalOpen(true);
  }, []);

  const handleRequestPay = useCallback(
    (orderType = 'INDIVIDUAL_PPV', shgBooking = null) => {
      if (!user) {
        setPendingAction({ type: 'pay', orderType, shgBooking });
        setAuthModalOpen(true);
        return;
      }
      setCheckoutState({ open: true, orderType, shgBooking });
    },
    [user]
  );

  const handleAuthSuccess = (authRes) => {
    setAuthModalOpen(false);
    if (
      pendingAction?.type === 'admin' ||
      (authRes?.user?.role === 'admin' &&
        typeof window !== 'undefined' &&
        window.location.pathname === '/admin')
    ) {
      navigate('/admin');
      return;
    }
    if (authRes?.eligibility?.canWatch && pendingAction?.orderType !== 'SHG_GROUP_PASS') {
      navigate('/watch');
      return;
    }
    if (pendingAction?.type === 'watch') {
      navigate('/watch');
      return;
    }
    setCheckoutState({
      open: true,
      orderType: pendingAction?.orderType || 'INDIVIDUAL_PPV',
      shgBooking: pendingAction?.shgBooking || null,
    });
  };

  return (
    <>
      <OpeningReveal replayTrigger={replayTrigger} />

      <Navbar
        onOpenAuth={handleOpenAuth}
        onOpenPay={(type) => handleRequestPay(type)}
        onReplayIntro={() => setReplayTrigger((n) => n + 1)}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              initialCenters={initialData?.shgCenters || []}
              onOpenTrailer={() => setTrailerOpen(true)}
              onOpenAuth={handleOpenAuth}
              onOpenPay={(type) => handleRequestPay(type)}
              onPayGroupBooking={(booking) => handleRequestPay('SHG_GROUP_PASS', booking)}
            />
          }
        />
        <Route
          path="/shg-booking"
          element={
            <HomePage
              initialCenters={initialData?.shgCenters || []}
              onOpenTrailer={() => setTrailerOpen(true)}
              onOpenAuth={handleOpenAuth}
              onOpenPay={(type) => handleRequestPay(type)}
              onPayGroupBooking={(booking) => handleRequestPay('SHG_GROUP_PASS', booking)}
            />
          }
        />
        <Route
          path="/watch"
          element={
            <WatchPage
              onOpenAuth={handleOpenAuth}
              onOpenPay={(type) => handleRequestPay(type)}
            />
          }
        />
        <Route path="/payment-status/:orderId" element={<PaymentStatusPage />} />
        <Route path="/about" element={<LegalPage pageKey="about" />} />
        <Route path="/contact" element={<LegalPage pageKey="contact" />} />
        <Route path="/privacy" element={<LegalPage pageKey="privacy" />} />
        <Route path="/terms" element={<LegalPage pageKey="terms" />} />
        <Route path="/refund-policy" element={<LegalPage pageKey="refund" />} />
        <Route
          path="/admin"
          element={<AdminDashboard onOpenAuth={handleOpenAuth} />}
        />
      </Routes>

      <Footer />
      <MobileBottomNav onOpenTrailer={() => setTrailerOpen(true)} />

      <TrailerModal
        open={trailerOpen}
        youtubeId={movie?.trailerYoutubeId || 'uheYhjOlJkw'}
        onClose={() => setTrailerOpen(false)}
      />

      <OtpLoginModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <CheckoutModal
        open={checkoutState.open}
        orderType={checkoutState.orderType}
        shgBooking={checkoutState.shgBooking}
        onClose={() =>
          setCheckoutState({ open: false, orderType: 'INDIVIDUAL_PPV', shgBooking: null })
        }
      />
    </>
  );
}

export function App({ initialData }) {
  return (
    <LanguageProvider>
      <AuthProvider initialData={initialData}>
        <AppShell initialData={initialData} />
      </AuthProvider>
    </LanguageProvider>
  );
}
