import React from 'react';

export const BRAND_LOGO_URL = '/assets/rinkulraj-films-logo.jpg';

export function BrandLogo({ className = 'brand-logo', alt = 'Rinkulraj Films Logo' }) {
  return <img src={BRAND_LOGO_URL} alt={alt} className={className} loading="eager" />;
}
