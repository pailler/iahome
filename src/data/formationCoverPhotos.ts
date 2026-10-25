/**
 * Couvertures photo des formations (format paysage, héros catalogue + fiche).
 * Fichiers locaux : /public/images/formations/{slug}.jpg
 */
export const FORMATION_COVER_PHOTOS: Record<string, string> = {
  'assistant-ia': '/images/formations/assistant-ia.jpg',
  'ia-collectivites-territoriales': '/images/formations/ia-collectivites-territoriales.jpg',
  'demystifier-ia-collectivite': '/images/formations/demystifier-ia-collectivite.jpg',
  'quotidien-ia': '/images/formations/quotidien-ia.jpg',
  'ia-entreprise': '/images/formations/ia-entreprise.jpg',
  'ia-avancee': '/images/formations/ia-avancee.jpg',
  'introduction-ia': '/images/formations/introduction-ia.jpg',
  'developpement-web': '/images/formations/developpement-web.jpg',
  'impression-3d': '/images/formations/impression-3d.jpg',
  'impression-3d-debutant': '/images/formations/impression-3d-debutant.jpg',
  'impression-3d-tinkercad': '/images/formations/impression-3d-tinkercad.jpg',
  'realite-virtuelle-meta-quest': '/images/formations/realite-virtuelle-meta-quest.jpg',
  'photographie-bases': '/images/formations/photographie-bases.jpg',
  'assistance-technique': '/images/formations/assistance-technique.jpg',
  'programmation-avec-robots-preparez-vos-enfants-a-l-avenir':
    '/images/formations/programmation-avec-robots-preparez-vos-enfants-a-l-avenir.jpg',
  'machine-learning-python': '/images/formations/machine-learning-python.jpg',
  'data-science-avancee': '/images/formations/data-science-avancee.jpg',
  'react-web-development': '/images/formations/react-web-development.jpg',
  'react-native-mobile': '/images/formations/react-native-mobile.jpg',
  'claude-cowork': '/images/formations/claude-cowork.jpg',
};

export function getFormationCoverPhoto(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  return FORMATION_COVER_PHOTOS[slug];
}
