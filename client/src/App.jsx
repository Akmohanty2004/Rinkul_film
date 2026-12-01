import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { OpeningReveal } from './components/OpeningReveal.jsx';
import { Navbar } from './components/Navbar.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { TrailerModal } from './components/TrailerModal.jsx';
import { OtpLoginModal } from './components/OtpLoginModal.jsx';
import { CheckoutModal } from './components/CheckoutModal.jsx';
import { LogoutConfirmModal } from './components/LogoutConfirmModal.jsx';
import { SectionPageLayout } from './components/SectionNavTabs.jsx';
import { PricingPassCard } from './components/PricingPassCard.jsx';
import { StoryJourney } from './components/StoryJourney.jsx';
import { WhyWatchSection } from './components/WhyWatchSection.jsx';
import { CastAndCrew } from './components/CastAndCrew.jsx';
import { HowToWatchSteps } from './components/HowToWatchSteps.jsx';
import { ShgBookingSection } from './components/ShgBookingSection.jsx';
import { Footer } from './components/Footer.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { WatchPage } from './pages/WatchPage.jsx';
import { PaymentStatusPage } from './pages/PaymentStatusPage.jsx';
import { LegalPage } from './pages/LegalPages.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

const ROUTE_TITLES = {
  '/': 'Mission Shakti ra Maa (ମିଶନ୍ ଶକ୍ତି ର ମା) | Rinkulraj Films',
  '/pass': '₹10 Watch Pass & Community Goal | Mission Shakti ra Maa',
  '/story': 'Story Journey (Kahani) | Mission Shakti ra Maa',
  '/why-watch': 'Why Watch | Mission Shakti ra Maa — Rinkulraj Films',
  '/cast': 'Cast & Production Credits | Mission Shakti ra Maa',
  '/how-to-watch': 'How to Watch Online | Mission Shakti ra Maa',
  '/shg-booking': 'Village SHG Group Booking (₹100) | Rinkulraj Films',
  '/watch': 'Private Theater Player | Mission Shakti ra Maa',
  '/admin': 'Producer Admin Panel | Rinkulraj Films',
  '/about': 'About Rinkulraj Films',
  '/contact': 'Contact & Support | Rinkulraj Films',
  '/privacy': 'Privacy Policy | Rinkulraj Films',
  '/terms': 'Terms & Anti-Piracy Policy | Rinkulraj Films',
  '/refund-policy': 'Refund & Cancellation Policy | Rinkulraj Films',
};

function DocumentTitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const clean = pathname.startsWith('/payment-status/') ? '/payment-status' : pathname;
    if (clean === '/payment-status') {
      document.title = 'Payment Status | Rinkulraj Films';
      return;
    }
    document.title = ROUTE_TITLES[clean] || ROUTE_TITLES['/'];
  }, [pathname]);
  return null;
}

function AppShell({ initialData }) {
  const navigate = useNavigate();
  const { user, movie } = useAuth();
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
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
    if (pendingAction?.type === 'login') {
      return;
    }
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
      <ScrollToTop />
      <DocumentTitleSync />
      <OpeningReveal replayTrigger={replayTrigger} />

      <Navbar
        onOpenAuth={handleOpenAuth}
        onOpenPay={(type) => handleRequestPay(type)}
        onReplayIntro={() => setReplayTrigger((n) => n + 1)}
        onRequestLogout={() => setLogoutModalOpen(true)}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              onOpenTrailer={() => setTrailerOpen(true)}
              onOpenPay={(type) => handleRequestPay(type)}
            />
          }
        />
        <Route
          path="/pass"
          element={
            <SectionPageLayout currentPath="/pass">
              <PricingPassCard
                onBuyIndividual={() => handleRequestPay('INDIVIDUAL_PPV')}
                onBuyGroup={() => handleRequestPay('SHG_GROUP_PASS')}
              />
            </SectionPageLayout>
          }
        />
        <Route
          path="/story"
          element={
            <SectionPageLayout currentPath="/story">
              <StoryJourney />
            </SectionPageLayout>
          }
        />
        <Route
          path="/why-watch"
          element={
            <SectionPageLayout currentPath="/why-watch">
              <WhyWatchSection />
            </SectionPageLayout>
          }
        />
        <Route
          path="/cast"
          element={
            <SectionPageLayout currentPath="/cast">
              <CastAndCrew />
            </SectionPageLayout>
          }
        />
        <Route
          path="/how-to-watch"
          element={
            <SectionPageLayout currentPath="/how-to-watch">
              <HowToWatchSteps
                onOpenAuth={handleOpenAuth}
                onOpenPay={(type) => handleRequestPay(type)}
              />
            </SectionPageLayout>
          }
        />
        <Route
          path="/shg-booking"
          element={
            <SectionPageLayout currentPath="/shg-booking">
              <ShgBookingSection
                initialCenters={initialData?.shgCenters || []}
                onPayGroupBooking={(booking) => handleRequestPay('SHG_GROUP_PASS', booking)}
              />
            </SectionPageLayout>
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
          element={
            <AdminDashboard
              onOpenAuth={handleOpenAuth}
              onRequestLogout={() => setLogoutModalOpen(true)}
            />
          }
        />
        <Route
          path="*"
          element={
            <HomePage
              onOpenTrailer={() => setTrailerOpen(true)}
              onOpenPay={(type) => handleRequestPay(type)}
            />
          }
        />
      </Routes>

      <Footer />
      <MobileBottomNav
        trailerOpen={trailerOpen}
        onOpenTrailer={() => setTrailerOpen(true)}
        onCloseTrailer={() => setTrailerOpen(false)}
      />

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

      <LogoutConfirmModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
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
