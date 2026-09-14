import Image from 'next/image';
import { favorisLandingSeo } from '@/data/favoris-landing-seo';
import { FAVORIS_CARD_URL } from '@/utils/productLandingHosts';

const IAHOME_ORIGIN = 'https://iahome.fr';
const externalTab = { target: '_blank', rel: 'noopener noreferrer' } as const;

function iahomeUrl(path: string) {
  return `${IAHOME_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

const concepts = [
  { icon: '📁', label: 'Catégories', detail: 'Regroupez vos liens par thème : télétravail, veille, outils, loisirs…' },
  { icon: '🤖', label: 'Assistant IA', detail: 'Ajoutez ou déplacez des liens en langage naturel.' },
  { icon: '🔍', label: 'Recherche', detail: 'Retrouvez rapidement un favori parmi des dizaines de liens.' },
  { icon: '🔐', label: 'Privé', detail: 'Chaque compte IAHome possède son propre dashboard synchronisé.' },
  { icon: '⚡', label: 'Accès rapide', detail: 'Votre page d’accès personnelle depuis favoris.iahome.fr.' },
  { icon: '🔄', label: 'Synchronisé', detail: 'Vos favoris suivent votre compte IAHome partout.' },
];

const useCases = [
  { title: 'Télétravail', text: 'Centralisez vos outils du quotidien : mail, drive, visio, gestion de projet.' },
  { title: 'Veille & formation', text: 'Gardez sous la main articles, MOOC, chaînes et ressources à consulter.' },
  { title: 'Start page personnelle', text: 'Remplacez une page de favoris navigateur par un dashboard intelligent.' },
];

function ProductHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-violet-300/10 bg-[#12082a]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Image src="/images/iahome-logo.png" alt="IAHome" width={104} height={34} className="h-8 w-auto shrink-0 object-contain" priority />
          <span className="hidden h-6 w-px bg-white/20 sm:block" aria-hidden />
          <a href="/" className="truncate text-sm font-semibold text-white hover:text-violet-200">Favoris</a>
        </div>
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2" aria-label="Navigation de la page">
          <a href="#fonctionnalites" className="rounded-lg px-3 py-2 text-sm font-medium text-violet-100 transition hover:bg-white/10 hover:text-white">Fonctionnalités</a>
          <a href="#faq" className="rounded-lg px-3 py-2 text-sm font-medium text-violet-100 transition hover:bg-white/10 hover:text-white">FAQ</a>
          <a href={FAVORIS_CARD_URL} className="ml-1 rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-400" {...externalTab}>Commencer</a>
        </nav>
      </div>
    </header>
  );
}

function LegalFooter() {
  return (
    <footer className="border-t border-violet-300/10 bg-[#0a0618] py-10 text-sm">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 text-center sm:px-6 lg:px-8">
        <Image src="/images/iahome-logo.png" alt="IAHome" width={112} height={36} className="mx-auto h-9 w-auto object-contain opacity-90" />
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2" aria-label="Liens légaux">
          <a href={iahomeUrl('/terms')} className="text-violet-200 hover:text-white" {...externalTab}>Mentions légales</a>
          <a href={iahomeUrl('/privacy')} className="text-violet-200 hover:text-white" {...externalTab}>Confidentialité</a>
          <a href={iahomeUrl('/contact')} className="text-violet-200 hover:text-white" {...externalTab}>Contact</a>
        </nav>
        <p className="text-slate-500">© {new Date().getFullYear()} IAHome — Favoris</p>
      </div>
    </footer>
  );
}

export default function FavorisLanding() {
  const { faqs, description, headline } = favorisLandingSeo;

  return (
    <div className="min-h-screen bg-[#12082a] text-white">
      <ProductHeader />
      <main>
        <section className="relative overflow-hidden border-b border-violet-300/10 bg-gradient-to-br from-[#1a0f3d] via-[#2d1b69] to-[#12082a]">
          <div className="relative mx-auto grid max-w-5xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8">
            <div>
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">DASHBOARD · 10 CRÉDITS PAR ACCÈS</p>
              <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{headline}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-violet-50/85 sm:text-xl">{description}</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a href={FAVORIS_CARD_URL} className="rounded-xl bg-violet-500 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-950/50 transition hover:bg-violet-400" {...externalTab}>Accéder via IAHome</a>
                <a href="#fonctionnalites" className="rounded-xl border border-violet-100/25 bg-white/5 px-6 py-3 font-semibold text-white transition hover:bg-white/10">Voir les fonctionnalités</a>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="relative overflow-hidden rounded-[2rem] border border-violet-100/20 bg-[#1e1245]/90 p-6 shadow-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-violet-200">Mes favoris</p>
                <ul className="mt-6 space-y-3">
                  {['Télétravail', 'Veille IA', 'Outils perso'].map((cat) => (
                    <li key={cat} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-violet-50/90">{cat}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="fonctionnalites" className="border-b border-violet-300/10 bg-[#150a32] py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold sm:text-4xl">Un dashboard pensé pour vos liens</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {concepts.map((item) => (
                <li key={item.label} className="rounded-2xl border border-violet-100/10 bg-[#1a0f3d] p-5">
                  <div className="text-2xl" aria-hidden>{item.icon}</div>
                  <h3 className="mt-3 font-semibold text-white">{item.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-violet-50/65">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="pour-qui" className="border-b border-violet-300/10 py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold sm:text-4xl">Pour quels usages ?</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {useCases.map((item) => (
                <article key={item.title} className="rounded-2xl border border-violet-100/10 bg-[#150a32] p-6">
                  <h3 className="font-semibold text-amber-200">{item.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-violet-50/70">{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="bg-[#0a0618] py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold">Questions fréquentes</h2>
            <div className="mt-8 space-y-4">
              {faqs.map((faq) => (
                <details key={faq.question} className="group rounded-2xl border border-violet-100/10 bg-white/5 px-5 py-4">
                  <summary className="cursor-pointer list-none font-semibold text-violet-50 [&::-webkit-details-marker]:hidden">{faq.question}</summary>
                  <p className="mt-3 text-sm leading-relaxed text-violet-50/65">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-violet-300/10 bg-[#2d1b69] py-14">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold">Prêt à organiser vos liens ?</h2>
            <p className="mx-auto mt-4 max-w-xl text-violet-50/75">Activez Favoris depuis IAHome et ouvrez votre dashboard sur favoris.iahome.fr.</p>
            <a href={FAVORIS_CARD_URL} className="mt-7 inline-flex rounded-xl bg-amber-300 px-8 py-3 font-semibold text-[#1a271c] shadow-lg transition hover:bg-amber-200" {...externalTab}>Ouvrir la fiche IAHome</a>
          </div>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
