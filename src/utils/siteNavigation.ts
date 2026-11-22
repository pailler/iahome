/** Chemin canonique du catalogue unifié (outils + IA générative). */
export const APPLIS_PATH = '/applis';

/** Liste complète : toutes les applis IA + outils sur une seule page. */
export const APPLIS_CATALOGUE_PATH = '/applis/catalogue';

/** Hub formations (nav Former, SEO, e-mails). */
export const FORMATION_PATH = '/formation';

/** Query pour le volet Particuliers sur la page formation (aide aux débutants). */
export const FORMATION_AUDIENCE_PARTICULIERS = 'particuliers' as const;

export const PARTICULIERS_AIDE_PATH = '/aide-aux-debutants';

export const PARTICULIERS_FORMATION_PATH = `${FORMATION_PATH}?audience=${FORMATION_AUDIENCE_PARTICULIERS}`;

/** URL absolue du catalogue (e-mails, JSON-LD, templates HTML). */
export const APPLIS_ABSOLUTE_URL = `https://iahome.fr${APPLIS_PATH}`;

export const ESSENTIELS_PATH = '/essentiels';

export const APPLIS_IA_SECTION = `${APPLIS_PATH}#applis-ia-generatives`;
export const APPLIS_OUTILS_SECTION = `${APPLIS_PATH}#applis-outils`;
export const ESSENTIELS_CATALOG_HREF = ESSENTIELS_PATH;

export const APPLIS_BREADCRUMB = {
  label: 'Applications',
  href: APPLIS_PATH,
} as const;

/** Libellé du menu principal pour le catalogue. */
export const APPLIS_NAV_LABEL = 'Applications';

/** Entrée du bouton Applications (header) — hub de choix avant le catalogue. */
export const APPLIS_NAV_PATH = '/applis/choisir';
export const APPLIS_CHOISIR_PATH = APPLIS_NAV_PATH;

/** Navigation principale — volet Entreprises. */
export const ENTREPRISES_HUB_LABEL = 'Entreprises';

export const ENTREPRISES_FORMER_PATH = FORMATION_PATH;
export const ENTREPRISES_FORMER_LABEL = 'Former';

export const ENTREPRISES_DEVELOPPER_PATH = '/entreprises/developper';
export const ENTREPRISES_DEVELOPPER_LABEL = 'Développer';

export const ENTREPRISES_BREADCRUMB = {
  label: ENTREPRISES_HUB_LABEL,
  href: ENTREPRISES_FORMER_PATH,
} as const;

export const ENTREPRISES_FORMER_BREADCRUMB = {
  label: ENTREPRISES_FORMER_LABEL,
  href: ENTREPRISES_FORMER_PATH,
} as const;

export const ENTREPRISES_DEVELOPPER_BREADCRUMB = {
  label: ENTREPRISES_DEVELOPPER_LABEL,
  href: ENTREPRISES_DEVELOPPER_PATH,
} as const;

/** Navigation principale — volet Particuliers / aide à l'utilisation. */
export const PARTICULIERS_NAV_PATH = PARTICULIERS_AIDE_PATH;
export const PARTICULIERS_NAV_LABEL = 'Particuliers';

export const PARTICULIERS_BREADCRUMB = {
  label: PARTICULIERS_NAV_LABEL,
  href: PARTICULIERS_NAV_PATH,
} as const;

/** Espace articles + commentaires (URL /blog conservée pour le SEO). */
export const DISCUSSIONS_PATH = '/blog';

export const DISCUSSIONS_BREADCRUMB = {
  label: 'Discussions',
  href: DISCUSSIONS_PATH,
} as const;

/** Navigation principale — volet Blog. */
export const BLOG_NAV_LABEL = 'Blog';
export const BLOG_SECTION_TITLE = 'Articles IAHome';

/** Textes génériques du site / e-mails. */
export const IAHOME_WELCOME_TAGLINE =
  'Un seul espace pour utiliser l’IA, se former et simplifier le numérique';
export const IAHOME_WELCOME_FULL = IAHOME_WELCOME_TAGLINE;

/** Bandeau header pour les visiteurs non connectés (accueil et pages publiques). */
export const IAHOME_GUEST_HEADER_TAGLINE =
  'Une plateforme unique, des applis indispensables, propulsées par l’IA';
export const IAHOME_PUBLIC_CONTACT_EMAIL = 'contact@iahome.fr';
