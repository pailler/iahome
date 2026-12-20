'use client';

import { useCallback, useEffect, useState } from 'react';
import EcosystemValueBlock from '@/components/marketing/EcosystemValueBlock';
import { HOME_HERO_SLIDES } from '@/data/homeHeroSlides';
import { getFormationCoverPhoto } from '@/data/formationCoverPhotos';
import {
  FORMATION_HERO_THEMES,
  resolveFormationHero,
  type HomeHeroFormationVisual,
} from '@/data/formationHomeHero';
import Link from 'next/link';
import {
  HOME_HERO_APPLI_IMAGES,
  HOME_HERO_APPLI_THEMES,
  homeHeroAppliCardHref,
  homeHeroAppliPrimaryCta,
  type HomeHeroAppliId,
} from '@/data/homeHeroApps';
import { createRandomOrder } from '@/utils/randomOrder';

const AUTO_MS = 8000;

function HeroParticles() {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden>
      <div className="absolute top-10 left-10 w-2 h-2 bg-yellow-400/30 rounded-full animate-pulse" />
      <div className="absolute top-20 right-20 w-1 h-1 bg-green-400/25 rounded-full animate-bounce" />
      <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-yellow-500/20 rounded-full animate-pulse" />
      <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-green-500/30 rounded-full animate-bounce" />
      <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-yellow-600/15 rounded-full animate-pulse" />
    </div>
  );
}

function AppliVisual({ appliId }: { appliId: HomeHeroAppliId }) {
  const theme = HOME_HERO_APPLI_THEMES[appliId];
  const image = HOME_HERO_APPLI_IMAGES[appliId];
  const isSvg = image.src.toLowerCase().includes('.svg');

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <div className={`absolute -top-3 -left-3 w-16 h-16 rounded-full animate-pulse ${theme.pulse}`} aria-hidden />
      <div
        className={`absolute -bottom-2 -right-2 w-14 h-14 rounded-lg rotate-12 animate-bounce ${theme.bounce}`}
        aria-hidden
      />
      <Link
        href={homeHeroAppliCardHref(appliId)}
        className={`relative block overflow-hidden rounded-2xl border-2 border-white/80 shadow-xl ring-1 aspect-[4/3] bg-white transition-shadow hover:shadow-2xl ${theme.ring}`}
        aria-label={`Fiche appli : ${image.alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={image.alt}
          className={`h-full w-full ${isSvg ? 'object-contain p-2' : 'object-cover'}`}
          loading="lazy"
          decoding="async"
        />
      </Link>
    </div>
  );
}

function FormationVisual({ variant }: { variant: HomeHeroFormationVisual }) {
  const meta = resolveFormationHero(variant);
  const theme = FORMATION_HERO_THEMES[variant];
  const photoSrc = getFormationCoverPhoto(meta.slug) ?? meta.heroImageSrc;
  const eager = variant === 'collectivites-generaliste';

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <div
        className={`absolute -top-3 -left-3 w-16 h-16 rounded-full animate-pulse ${theme.pulse}`}
        aria-hidden
      />
      <div
        className={`absolute -bottom-2 -right-2 w-14 h-14 rounded-lg rotate-12 animate-bounce ${theme.bounce}`}
        aria-hidden
      />
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-white/80 shadow-xl ring-1 aspect-[4/3] ${theme.ring}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoSrc}
          alt={meta.heroImageAlt}
          className="h-full w-full object-cover"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
      </div>
    </div>
  );
}

export default function HomeHeroCarousel() {
  const [orderedSlides, setOrderedSlides] = useState(HOME_HERO_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setOrderedSlides(createRandomOrder(HOME_HERO_SLIDES));
  }, []);

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + orderedSlides.length) % orderedSlides.length);
  }, [orderedSlides.length]);

  const next = useCallback(() => {
    goTo(activeIndex + 1);
  }, [activeIndex, goTo]);

  const prev = useCallback(() => {
    goTo(activeIndex - 1);
  }, [activeIndex, goTo]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(next, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [next, paused]);

  const slide = orderedSlides[activeIndex] ?? HOME_HERO_SLIDES[0];

  return (
    <section
      className="bg-gradient-to-br from-yellow-100 via-green-50 to-green-200 py-16 relative overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Mise en avant IAHome"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <HeroParticles />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 min-h-[20rem] lg:min-h-[18rem]">
          <div className="flex-1 max-w-2xl w-full">
            <div
              key={slide.id}
              className="home-hero-slide-fade-in"
              aria-live="polite"
            >
              {slide.isNovelty && (
                <p className="mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md ring-2 ring-white/60">
                    <span aria-hidden>✨</span>
                    Nouveauté
                  </span>
                </p>
              )}
              <EcosystemValueBlock
                variant="home"
                layout="hero"
                heroTitleScale="compact"
                heroHeadingLevel="h2"
                showPillars={false}
                showAudiences={false}
                showProof={false}
                contentOverride={{
                  eyebrow: slide.eyebrow,
                  headline: slide.headline,
                  headlineAccent: slide.headlineAccent,
                  subheadline: slide.subheadline,
                  oneLiner: slide.oneLiner,
                }}
                primaryCta={
                  slide.visual === 'appli' && slide.appliId
                    ? homeHeroAppliPrimaryCta(slide.appliId)
                    : slide.primaryCta
                }
                secondaryCta={slide.secondaryCta}
              />
            </div>
          </div>

          <div className="flex-1 flex justify-center w-full">
            <div key={`visual-${slide.id}`} className="w-full flex justify-center">
              {slide.visual === 'formation' ? (
                <FormationVisual variant={slide.formationVisual ?? 'assistant-ia'} />
              ) : slide.appliId ? (
                <AppliVisual appliId={slide.appliId} />
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Slides du diaporama">
            {orderedSlides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === activeIndex}
                aria-label={`Slide ${i + 1} : ${s.headline}`}
                onClick={() => goTo(i)}
                className={`h-2.5 rounded-full transition-all ${
                  i === activeIndex ? 'w-10 bg-green-700' : 'w-2.5 bg-green-300 hover:bg-green-500'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-green-700/30 bg-white/80 text-green-900 font-bold hover:bg-white shadow-sm"
              aria-label="Slide précédente"
            >
              ‹
            </button>
            <span className="text-sm font-medium text-green-900/80 tabular-nums">
              {activeIndex + 1} / {orderedSlides.length}
            </span>
            <button
              type="button"
              onClick={next}
              className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-green-700/30 bg-white/80 text-green-900 font-bold hover:bg-white shadow-sm"
              aria-label="Slide suivante"
            >
              ›
            </button>
          </div>
        </div>
      </div>

    </section>
  );
}
