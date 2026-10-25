'use client';

import SegmentErrorBoundary from '@/components/SegmentErrorBoundary';
import HomeHeroCarousel from '@/components/marketing/HomeHeroCarousel';

export default function HomeHeroCarouselSafe() {
  return (
    <SegmentErrorBoundary label="home-hero">
      <HomeHeroCarousel />
    </SegmentErrorBoundary>
  );
}
