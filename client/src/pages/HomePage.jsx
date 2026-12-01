import React from 'react';
import { IkatDivider } from '../components/IkatDivider.jsx';
import { HeroSection } from '../components/HeroSection.jsx';
import { PricingPassCard } from '../components/PricingPassCard.jsx';
import { StoryJourney } from '../components/StoryJourney.jsx';
import { WhyWatchSection } from '../components/WhyWatchSection.jsx';
import { CastAndCrew } from '../components/CastAndCrew.jsx';
import { HowToWatchSteps } from '../components/HowToWatchSteps.jsx';
import { ShgBookingSection } from '../components/ShgBookingSection.jsx';

export function HomePage({
  initialCenters = [],
  onOpenTrailer,
  onOpenAuth,
  onOpenPay,
  onPayGroupBooking,
}) {
  return (
    <main id="top">
      <HeroSection
        onOpenTrailer={onOpenTrailer}
        onWatchOrPay={() => onOpenPay('INDIVIDUAL_PPV')}
      />
      <IkatDivider />
      <PricingPassCard
        onBuyIndividual={() => onOpenPay('INDIVIDUAL_PPV')}
        onBuyGroup={() => onOpenPay('SHG_GROUP_PASS')}
      />
      <IkatDivider />
      <StoryJourney />
      <WhyWatchSection />
      <IkatDivider />
      <CastAndCrew />
      <HowToWatchSteps
        onOpenAuth={onOpenAuth}
        onOpenPay={() => onOpenPay('INDIVIDUAL_PPV')}
      />
      <IkatDivider />
      <ShgBookingSection
        initialCenters={initialCenters}
        onPayGroupBooking={onPayGroupBooking}
      />
    </main>
  );
}
