import Link from 'next/link';
import { APPLIS_CATALOGUE_PATH, APPLIS_IA_SECTION, APPLIS_OUTILS_SECTION } from '@/utils/siteNavigation';

type ApplisCatalogHubProps = {
  variant?: 'inline' | 'landing';
  className?: string;
};

const HUB_CARD_DEFS = [
  {
    id: 'ia',
    icon: '🤖',
    title: 'Applis IA génératives',
    description:
      'Images, audio, vidéo, transcription, 3D… GPU IAHome, sans installation. Utilisation autonome ou avec accompagnement.',
    inlineHref: APPLIS_IA_SECTION,
    landingHref: `${APPLIS_CATALOGUE_PATH}#applis-ia-generatives`,
    accent: 'border-violet-300 bg-gradient-to-br from-violet-50 to-fuchsia-50 text-violet-950',
    cta: 'Explorer les applis IA →',
  },
  {
    id: 'outils',
    icon: '🧰',
    title: 'Autres applis & outils',
    description:
      'PDF, transfert de fichiers, QR codes, photobooth, vote en direct, Home Assistant… outils du quotidien sans IA lourde.',
    inlineHref: APPLIS_OUTILS_SECTION,
    landingHref: `${APPLIS_CATALOGUE_PATH}#applis-outils`,
    accent: 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-950',
    cta: 'Voir les outils essentiels →',
  },
] as const;

export default function ApplisCatalogHub({ variant = 'inline', className = '' }: ApplisCatalogHubProps) {
  const isLanding = variant === 'landing';
  const hubCards = HUB_CARD_DEFS.map((card) => ({
    ...card,
    href: isLanding ? card.landingHref : card.inlineHref,
  }));

  return (
    <div className={className}>
      <div className="max-w-3xl mb-6">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 mb-2">
          Catalogue IAHome
        </p>
        <h2 className={`font-bold text-gray-900 mb-3 ${isLanding ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>
          Choisissez votre univers d&apos;applications
        </h2>
        <p className="text-gray-600">
          Deux familles complémentaires : l&apos;IA générative sur nos serveurs GPU, et les outils pratiques pour le
          quotidien ou l&apos;événementiel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-4">
        {hubCards.map((card) => (
          <Link
            key={card.id}
            href={card.href}
            className={`group rounded-2xl border-2 p-6 sm:p-7 transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${card.accent}`}
          >
            <span className="text-3xl mb-3 block" aria-hidden>
              {card.icon}
            </span>
            <h3 className="text-xl font-bold mb-2">{card.title}</h3>
            <p className="text-sm leading-relaxed opacity-90 mb-4">{card.description}</p>
            <span className="inline-flex text-sm font-bold underline decoration-2 underline-offset-4 group-hover:opacity-80">
              {card.cta}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
