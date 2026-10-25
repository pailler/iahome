import { APPLIS_IA_SECTION } from '@/utils/siteNavigation';

export type HomeHeroAppliId =
  | 'stablediffusion'
  | 'whisper'
  | 'photomaker'
  | 'comfyui'
  | 'qrcodes'
  | 'pdf'
  | 'cv-generator'
  | 'favoris'
  | 'hi3dgen';

export type HomeHeroAppliTheme = {
  pulse: string;
  bounce: string;
  ring: string;
};

export const HOME_HERO_APPLI_THEMES: Record<HomeHeroAppliId, HomeHeroAppliTheme> = {
  stablediffusion: {
    pulse: 'bg-violet-300/50',
    bounce: 'bg-fuchsia-300/50',
    ring: 'ring-violet-200/60',
  },
  whisper: {
    pulse: 'bg-sky-300/50',
    bounce: 'bg-blue-300/50',
    ring: 'ring-sky-200/60',
  },
  photomaker: {
    pulse: 'bg-pink-300/50',
    bounce: 'bg-rose-300/50',
    ring: 'ring-pink-200/60',
  },
  comfyui: {
    pulse: 'bg-indigo-300/50',
    bounce: 'bg-purple-300/50',
    ring: 'ring-indigo-200/60',
  },
  qrcodes: {
    pulse: 'bg-emerald-300/50',
    bounce: 'bg-teal-300/50',
    ring: 'ring-emerald-200/60',
  },
  pdf: {
    pulse: 'bg-red-300/50',
    bounce: 'bg-orange-300/50',
    ring: 'ring-red-200/60',
  },
  'cv-generator': {
    pulse: 'bg-slate-300/50',
    bounce: 'bg-blue-300/50',
    ring: 'ring-slate-200/60',
  },
  favoris: {
    pulse: 'bg-yellow-300/50',
    bounce: 'bg-amber-300/50',
    ring: 'ring-yellow-200/60',
  },
  hi3dgen: {
    pulse: 'bg-lime-300/50',
    bounce: 'bg-green-300/50',
    ring: 'ring-lime-200/60',
  },
};

export const HOME_HERO_APPLI_IMAGES: Record<HomeHeroAppliId, { src: string; alt: string }> = {
  stablediffusion: {
    src: '/images/stablediffusion.jpg',
    alt: 'Stable Diffusion sur IAHome — génération d’images',
  },
  whisper: {
    src: '/images/module-visuals/whisper-module.svg',
    alt: 'Whisper IA — transcription audio',
  },
  photomaker: {
    src: '/images/iaphoto.jpg',
    alt: 'PhotoMaker — portraits IA',
  },
  comfyui: {
    src: '/images/comfyui.jpg',
    alt: 'ComfyUI — workflows de génération d’images',
  },
  qrcodes: {
    src: '/images/qrcodes.jpg',
    alt: 'QR codes dynamiques IAHome',
  },
  pdf: {
    src: '/images/pdf-icon.svg',
    alt: 'PDF + IA — fusion, conversion et résumé',
  },
  'cv-generator': {
    src: '/images/cv-generator.svg',
    alt: 'Générateur de CV IA — export PDF',
  },
  favoris: {
    src: '/images/favoris.jpg',
    alt: 'Gestion de favoris avec assistant IA',
  },
  hi3dgen: {
    src: '/images/comfyui.jpg',
    alt: 'Hi3DGen — modèles 3D à partir d’images',
  },
};

export const HOME_HERO_APPLI_CTA_SECONDARY = {
  href: APPLIS_IA_SECTION,
  label: 'Toutes les applis IA',
} as const;

export const HOME_HERO_APPLI_PRIMARY_CTA_LABEL = 'Accéder à l’appli';

export const HOME_HERO_APPLI_PRIMARY_CTA_CLASS =
  'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-violet-600 to-purple-600 text-white px-8 py-3.5 rounded-xl hover:from-violet-500 hover:to-purple-500 transition-all font-bold text-center shadow-lg';

/** Fiche produit canonique (page /card), pas l’ouverture directe de l’appli. */
export function homeHeroAppliCardHref(id: HomeHeroAppliId): `/card/${HomeHeroAppliId}` {
  return `/card/${id}`;
}

export function homeHeroAppliPrimaryCta(id: HomeHeroAppliId) {
  return {
    href: homeHeroAppliCardHref(id),
    label: HOME_HERO_APPLI_PRIMARY_CTA_LABEL,
    className: HOME_HERO_APPLI_PRIMARY_CTA_CLASS,
  };
}
