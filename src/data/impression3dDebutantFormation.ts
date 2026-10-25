/** Parcours découverte impression 3D (matériel, filaments, premiers prints). */
export const IMPRESSION_3D_DEBUTANT_FORMATION = {
  slug: 'impression-3d-debutant',
  href: '/formation/impression-3d-debutant',
  title: 'Impression 3D débutant',
  eyebrow: 'Fab lab · Makers · Débutant',
  headline: 'Impression 3D',
  headlineAccent: '— matériel, réglages et premiers objets.',
  subheadline:
    'Comprenez le fonctionnement d’une imprimante filament, choisissez vos consommables et réalisez vos premières impressions en sécurité. Idéal avant Tinkercad ou en complément.',
  oneLiner: '8 h · matériel · slicer · dépannage · support en français.',
  heroImageSrc: '/images/formations/impression-3d-debutant.jpg',
  heroImageAlt: 'Formation impression 3D débutant — imprimante et filament',
  ctaLabel: 'Accéder à la formation',
  secondaryCta: { href: '/formation/impression-3d-tinkercad', label: 'Modéliser avec Tinkercad' },
  meta: {
    durationLabel: '8 h',
    category: 'Impression 3D',
    difficulty: 'Débutant',
  },
} as const;
