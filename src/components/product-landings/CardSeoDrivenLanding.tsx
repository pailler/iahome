import Image from 'next/image';
import type { SubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { getProductLandingSeo } from '@/data/productLandingSeoRegistry';

const IAHOME_ORIGIN = 'https://iahome.fr';
const externalTab = { target: '_blank', rel: 'noopener noreferrer' } as const;

type Accent = {
  headerBg: string;
  heroGlow: string;
  eyebrow: string;
  bodyText: string;
  border: string;
  cardBg: string;
  cta: string;
  ctaHover: string;
  footerLink: string;
};

const ACCENTS: Partial<Record<SubdomainLandingKey, Accent>> = {
  tts: {
    headerBg: 'bg-sky-950/95',
    heroGlow: 'rgba(14,165,233,0.35)',
    eyebrow: 'text-sky-300',
    bodyText: 'text-sky-100/80',
    border: 'border-white/10',
    cardBg: 'bg-sky-950/40',
    cta: 'bg-sky-500',
    ctaHover: 'hover:bg-sky-400',
    footerLink: 'text-sky-200',
  },
  pdf: {
    headerBg: 'bg-amber-950/95',
    heroGlow: 'rgba(245,158,11,0.35)',
    eyebrow: 'text-amber-300',
    bodyText: 'text-amber-100/80',
    border: 'border-white/10',
    cardBg: 'bg-amber-950/40',
    cta: 'bg-amber-500',
    ctaHover: 'hover:bg-amber-400',
    footerLink: 'text-amber-200',
  },
  administration: {
    headerBg: 'bg-slate-900/95',
    heroGlow: 'rgba(148,163,184,0.35)',
    eyebrow: 'text-slate-300',
    bodyText: 'text-slate-100/80',
    border: 'border-white/10',
    cardBg: 'bg-slate-900/40',
    cta: 'bg-slate-500',
    ctaHover: 'hover:bg-slate-400',
    footerLink: 'text-slate-200',
  },
  birefnet: {
    headerBg: 'bg-emerald-950/95',
    heroGlow: 'rgba(16,185,129,0.35)',
    eyebrow: 'text-emerald-300',
    bodyText: 'text-emerald-100/80',
    border: 'border-white/10',
    cardBg: 'bg-emerald-950/40',
    cta: 'bg-emerald-500',
    ctaHover: 'hover:bg-emerald-400',
    footerLink: 'text-emerald-200',
  },
  florence2: {
    headerBg: 'bg-violet-950/95',
    heroGlow: 'rgba(139,92,246,0.35)',
    eyebrow: 'text-violet-300',
    bodyText: 'text-violet-100/80',
    border: 'border-white/10',
    cardBg: 'bg-violet-950/40',
    cta: 'bg-violet-500',
    ctaHover: 'hover:bg-violet-400',
    footerLink: 'text-violet-200',
  },
};

const DEFAULT_ACCENT: Accent = {
  headerBg: 'bg-indigo-950/95',
  heroGlow: 'rgba(99,102,241,0.35)',
  eyebrow: 'text-indigo-300',
  bodyText: 'text-indigo-100/80',
  border: 'border-white/10',
  cardBg: 'bg-indigo-950/40',
  cta: 'bg-indigo-500',
  ctaHover: 'hover:bg-indigo-400',
  footerLink: 'text-indigo-200',
};

function iahomeUrl(path: string) {
  return `${IAHOME_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

type Props = {
  landingKey: SubdomainLandingKey;
  cardUrl: string;
};

export default function CardSeoDrivenLanding({ landingKey, cardUrl }: Props) {
  const seo = getProductLandingSeo(landingKey);
  const accent = ACCENTS[landingKey] ?? DEFAULT_ACCENT;
  const { headline, description, productName, features, faqs } = seo;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <header className={`sticky top-0 z-20 border-b ${accent.border} ${accent.headerBg} backdrop-blur-md`}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Image
              src="/images/iahome-logo.png"
              alt="IAHome"
              width={104}
              height={34}
              className="h-8 w-auto shrink-0 object-contain"
              priority
            />
            <span className="hidden h-6 w-px bg-white/20 sm:block" aria-hidden />
            <a href="/" className={`truncate text-sm font-semibold text-white ${accent.bodyText}`}>
              {productName}
            </a>
          </div>
          <nav className="flex flex-wrap items-center gap-1 sm:gap-2" aria-label="Navigation de la page">
            <a
              href="#fonctionnalites"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/10 hover:text-white ${accent.bodyText}`}
            >
              Fonctionnalités
            </a>
            {faqs.length > 0 && (
              <a
                href="#faq"
                className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/10 hover:text-white ${accent.bodyText}`}
              >
                FAQ
              </a>
            )}
            <a
              href={cardUrl}
              className={`ml-1 rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${accent.cta} ${accent.ctaHover}`}
              {...externalTab}
            >
              Commencer
            </a>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(ellipse at top, ${accent.heroGlow}, transparent 55%)` }}
        />
        <div className="relative mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <p className={`mb-4 text-sm font-semibold uppercase tracking-wider ${accent.eyebrow}`}>IAHome</p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">{headline}</h1>
          <p className={`mt-6 max-w-2xl text-lg sm:text-xl ${accent.bodyText}`}>{description}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a
              href={cardUrl}
              className={`rounded-xl px-6 py-3 text-base font-semibold text-white shadow-lg transition ${accent.cta} ${accent.ctaHover}`}
              {...externalTab}
            >
              Accéder via IAHome
            </a>
            {features.length > 0 && (
              <a
                href="#fonctionnalites"
                className="rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10"
              >
                Voir les fonctionnalités
              </a>
            )}
          </div>
        </div>
      </section>

      {features.length > 0 && (
        <section id="fonctionnalites" className={`border-t ${accent.border} bg-slate-950/40 py-16`}>
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold sm:text-3xl">Fonctionnalités</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {features.map((feature) => (
                <li key={feature} className={`rounded-2xl border ${accent.border} bg-white/5 p-5`}>
                  <p className="text-sm leading-relaxed text-white/90">{feature}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section id="faq" className={`border-t ${accent.border} bg-slate-950/50 py-16`}>
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold sm:text-3xl">Questions fréquentes</h2>
            <div className="mt-8 space-y-4">
              {faqs.map((f) => (
                <details key={f.question} className={`group rounded-2xl border ${accent.border} bg-white/5 px-5 py-4`}>
                  <summary className="cursor-pointer list-none font-semibold text-white [&::-webkit-details-marker]:hidden">
                    {f.question}
                  </summary>
                  <p className={`mt-3 text-sm ${accent.bodyText}`}>{f.answer}</p>
                </details>
              ))}
            </div>
            <div className="mt-10">
              <a
                href={cardUrl}
                className={`inline-flex rounded-xl px-6 py-3 font-semibold text-white transition ${accent.cta} ${accent.ctaHover}`}
                {...externalTab}
              >
                Ouvrir la fiche IAHome
              </a>
            </div>
          </div>
        </section>
      )}

      <footer className={`border-t ${accent.border} bg-slate-950 py-10 text-sm`}>
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 text-center sm:px-6 lg:px-8">
          <Image
            src="/images/iahome-logo.png"
            alt="IAHome"
            width={112}
            height={36}
            className="mx-auto h-9 w-auto object-contain opacity-90"
          />
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2" aria-label="Liens légaux">
            <a href={iahomeUrl('/terms')} className={`${accent.footerLink} hover:text-white`} {...externalTab}>
              Mentions légales
            </a>
            <a href={iahomeUrl('/privacy')} className={`${accent.footerLink} hover:text-white`} {...externalTab}>
              Confidentialité
            </a>
            <a href={iahomeUrl('/contact')} className={`${accent.footerLink} hover:text-white`} {...externalTab}>
              Contact
            </a>
          </nav>
          <p className="text-slate-400">
            © {new Date().getFullYear()} IAHome — {productName}
          </p>
        </div>
      </footer>
    </div>
  );
}