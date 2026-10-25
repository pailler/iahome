import { CNFPT_INSPIRED_FORMATION } from '@/data/cnfptInspiredFormation';
import { COLLECTIVITES_GENERALISTE_FORMATION } from '@/data/collectivitesGeneralisteFormation';
import { HOME_FEATURED_FORMATION } from '@/data/homeFeaturedFormation';
import { TINKERCAD_IMPRESSION_3D_FORMATION } from '@/data/tinkercadImpression3dFormation';
import { REALITE_VIRTUELLE_QUEST_FORMATION } from '@/data/realiteVirtuelleQuestFormation';
import { IMPRESSION_3D_DEBUTANT_FORMATION } from '@/data/impression3dDebutantFormation';
import { QUOTIDIEN_IA_FORMATION } from '@/data/quotidienIaFormation';
import { CLAUDE_COWORK_FORMATION } from '@/data/claudeCoworkFormation';
import {
  HOME_HERO_APPLI_CTA_SECONDARY,
  homeHeroAppliPrimaryCta,
  type HomeHeroAppliId,
} from '@/data/homeHeroApps';
import type { HomeHeroFormationVisual } from '@/data/formationHomeHero';

export type { HomeHeroFormationVisual };

export type HomeHeroSlideVisual = 'formation' | 'appli';

export type HomeHeroSlide = {
  id: string;
  isNovelty?: boolean;
  eyebrow: string;
  headline: string;
  headlineAccent: string;
  subheadline: string;
  oneLiner: string;
  primaryCta: { href: string; label: string; className?: string };
  secondaryCta?: { href: string; label: string };
  visual: HomeHeroSlideVisual;
  formationVisual?: HomeHeroFormationVisual;
  appliId?: HomeHeroAppliId;
};

export const HOME_HERO_SLIDES: HomeHeroSlide[] = [
  {
    id: 'formation-claude-cowork',
    isNovelty: true,
    formationVisual: 'claude-cowork',
    eyebrow: CLAUDE_COWORK_FORMATION.eyebrow,
    headline: CLAUDE_COWORK_FORMATION.headline,
    headlineAccent: CLAUDE_COWORK_FORMATION.headlineAccent,
    subheadline: CLAUDE_COWORK_FORMATION.subheadline,
    oneLiner: `${CLAUDE_COWORK_FORMATION.meta.category} · ${CLAUDE_COWORK_FORMATION.meta.durationLabel} · support en français`,
    primaryCta: {
      href: CLAUDE_COWORK_FORMATION.href,
      label: CLAUDE_COWORK_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-stone-700 to-amber-700 text-white px-8 py-3.5 rounded-xl hover:from-stone-600 hover:to-amber-600 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: CLAUDE_COWORK_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-demystifier-ia-collectivite',
    isNovelty: true,
    formationVisual: 'collectivites-generaliste',
    eyebrow: COLLECTIVITES_GENERALISTE_FORMATION.eyebrow,
    headline: COLLECTIVITES_GENERALISTE_FORMATION.headline,
    headlineAccent: COLLECTIVITES_GENERALISTE_FORMATION.headlineAccent,
    subheadline: COLLECTIVITES_GENERALISTE_FORMATION.subheadline,
    oneLiner: `${COLLECTIVITES_GENERALISTE_FORMATION.meta.category} · ${COLLECTIVITES_GENERALISTE_FORMATION.meta.durationLabel} · support en français`,
    primaryCta: {
      href: COLLECTIVITES_GENERALISTE_FORMATION.href,
      label: COLLECTIVITES_GENERALISTE_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-amber-600 to-orange-600 text-white px-8 py-3.5 rounded-xl hover:from-amber-500 hover:to-orange-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: COLLECTIVITES_GENERALISTE_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-ia-collectivites-cnfpt',
    isNovelty: true,
    formationVisual: 'collectivites-cnfpt',
    eyebrow: CNFPT_INSPIRED_FORMATION.eyebrow,
    headline: CNFPT_INSPIRED_FORMATION.headline,
    headlineAccent: CNFPT_INSPIRED_FORMATION.headlineAccent,
    subheadline: CNFPT_INSPIRED_FORMATION.subheadline,
    oneLiner: `${CNFPT_INSPIRED_FORMATION.meta.category} · ${CNFPT_INSPIRED_FORMATION.meta.durationLabel} · support en français`,
    primaryCta: {
      href: CNFPT_INSPIRED_FORMATION.href,
      label: CNFPT_INSPIRED_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3.5 rounded-xl hover:from-blue-500 hover:to-indigo-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: CNFPT_INSPIRED_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-assistant-ia',
    isNovelty: true,
    formationVisual: 'assistant-ia',
    eyebrow: HOME_FEATURED_FORMATION.eyebrow,
    headline: HOME_FEATURED_FORMATION.headline,
    headlineAccent: HOME_FEATURED_FORMATION.headlineAccent,
    subheadline: HOME_FEATURED_FORMATION.subheadline,
    oneLiner: `${HOME_FEATURED_FORMATION.meta.category} · ${HOME_FEATURED_FORMATION.meta.durationLabel} · support en français`,
    primaryCta: {
      href: HOME_FEATURED_FORMATION.href,
      label: HOME_FEATURED_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-teal-600 to-emerald-600 text-white px-8 py-3.5 rounded-xl hover:from-teal-500 hover:to-emerald-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: HOME_FEATURED_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-impression-3d-tinkercad',
    isNovelty: true,
    formationVisual: 'impression-3d-tinkercad',
    eyebrow: TINKERCAD_IMPRESSION_3D_FORMATION.eyebrow,
    headline: TINKERCAD_IMPRESSION_3D_FORMATION.headline,
    headlineAccent: TINKERCAD_IMPRESSION_3D_FORMATION.headlineAccent,
    subheadline: TINKERCAD_IMPRESSION_3D_FORMATION.subheadline,
    oneLiner: `${TINKERCAD_IMPRESSION_3D_FORMATION.meta.category} · ${TINKERCAD_IMPRESSION_3D_FORMATION.meta.durationLabel}`,
    primaryCta: {
      href: TINKERCAD_IMPRESSION_3D_FORMATION.href,
      label: TINKERCAD_IMPRESSION_3D_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-cyan-600 to-teal-600 text-white px-8 py-3.5 rounded-xl hover:from-cyan-500 hover:to-teal-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: TINKERCAD_IMPRESSION_3D_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-realite-virtuelle-meta-quest',
    isNovelty: true,
    formationVisual: 'realite-virtuelle-meta-quest',
    eyebrow: REALITE_VIRTUELLE_QUEST_FORMATION.eyebrow,
    headline: REALITE_VIRTUELLE_QUEST_FORMATION.headline,
    headlineAccent: REALITE_VIRTUELLE_QUEST_FORMATION.headlineAccent,
    subheadline: REALITE_VIRTUELLE_QUEST_FORMATION.subheadline,
    oneLiner: `${REALITE_VIRTUELLE_QUEST_FORMATION.meta.category} · ${REALITE_VIRTUELLE_QUEST_FORMATION.meta.durationLabel}`,
    primaryCta: {
      href: REALITE_VIRTUELLE_QUEST_FORMATION.href,
      label: REALITE_VIRTUELLE_QUEST_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-purple-600 to-violet-600 text-white px-8 py-3.5 rounded-xl hover:from-purple-500 hover:to-violet-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: REALITE_VIRTUELLE_QUEST_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-impression-3d-debutant',
    formationVisual: 'impression-3d-debutant',
    eyebrow: IMPRESSION_3D_DEBUTANT_FORMATION.eyebrow,
    headline: IMPRESSION_3D_DEBUTANT_FORMATION.headline,
    headlineAccent: IMPRESSION_3D_DEBUTANT_FORMATION.headlineAccent,
    subheadline: IMPRESSION_3D_DEBUTANT_FORMATION.subheadline,
    oneLiner: `${IMPRESSION_3D_DEBUTANT_FORMATION.meta.category} · ${IMPRESSION_3D_DEBUTANT_FORMATION.meta.durationLabel}`,
    primaryCta: {
      href: IMPRESSION_3D_DEBUTANT_FORMATION.href,
      label: IMPRESSION_3D_DEBUTANT_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-orange-600 to-amber-600 text-white px-8 py-3.5 rounded-xl hover:from-orange-500 hover:to-amber-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: IMPRESSION_3D_DEBUTANT_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'formation-quotidien-ia',
    formationVisual: 'quotidien-ia',
    eyebrow: QUOTIDIEN_IA_FORMATION.eyebrow,
    headline: QUOTIDIEN_IA_FORMATION.headline,
    headlineAccent: QUOTIDIEN_IA_FORMATION.headlineAccent,
    subheadline: QUOTIDIEN_IA_FORMATION.subheadline,
    oneLiner: `${QUOTIDIEN_IA_FORMATION.meta.category} · ${QUOTIDIEN_IA_FORMATION.meta.durationLabel}`,
    primaryCta: {
      href: QUOTIDIEN_IA_FORMATION.href,
      label: QUOTIDIEN_IA_FORMATION.ctaLabel,
      className:
        'inline-flex min-h-[52px] items-center justify-center bg-gradient-to-r from-rose-600 to-pink-600 text-white px-8 py-3.5 rounded-xl hover:from-rose-500 hover:to-pink-500 transition-all font-bold text-center shadow-lg',
    },
    secondaryCta: QUOTIDIEN_IA_FORMATION.secondaryCta,
    visual: 'formation',
  },
  {
    id: 'appli-stable-diffusion',
    isNovelty: true,
    appliId: 'stablediffusion',
    eyebrow: 'Appli IA générative · GPU IAHome',
    headline: 'Stable Diffusion,',
    headlineAccent: 'vos images pro sans installer de logiciel.',
    subheadline:
      'Générez affiches, visuels réseaux sociaux ou concepts créatifs depuis le navigateur. L’appli s’exécute sur notre station NVIDIA sur iahome.fr.',
    oneLiner: 'IA générative · crédits transparents · PC ou smartphone.',
    primaryCta: homeHeroAppliPrimaryCta('stablediffusion'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-whisper',
    appliId: 'whisper',
    eyebrow: 'Appli IA · Audio & réunions',
    headline: 'Whisper IA,',
    headlineAccent: 'transcrivez et résumez en français.',
    subheadline:
      'Convertissez vos enregistrements, réunions ou messages vocaux en texte structuré. Idéal pour comptes rendus et sous-titrage, directement sur IAHome.',
    oneLiner: 'Transcription · résumé · export texte.',
    primaryCta: homeHeroAppliPrimaryCta('whisper'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-photomaker',
    appliId: 'photomaker',
    eyebrow: 'Appli IA · Portraits & visuels',
    headline: 'PhotoMaker,',
    headlineAccent: 'des portraits cohérents en quelques clics.',
    subheadline:
      'Créez des visuels personnalisés à partir de vos photos de référence. Parfait pour affiches, avatars pro ou contenus réseaux sociaux.',
    oneLiner: 'Génération d’images · styles variés · navigateur.',
    primaryCta: homeHeroAppliPrimaryCta('photomaker'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-comfyui',
    appliId: 'comfyui',
    eyebrow: 'Appli IA générative · Workflows',
    headline: 'ComfyUI,',
    headlineAccent: 'contrôle total sur chaque étape.',
    subheadline:
      'Enchaînez nœuds, modèles et prétraitements pour des pipelines image avancés — hébergé sur IAHome, sans installation locale.',
    oneLiner: 'Workflows visuels · GPU IAHome · créateurs exigeants.',
    primaryCta: homeHeroAppliPrimaryCta('comfyui'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-qrcodes',
    appliId: 'qrcodes',
    eyebrow: 'Essentiel · QR codes dynamiques',
    headline: 'QR codes IAHome,',
    headlineAccent: 'liens modifiables et statistiques.',
    subheadline:
      'Créez des QR dynamiques pour événements, collectivités ou communication : mettez à jour la destination sans réimprimer.',
    oneLiner: 'QR dynamiques · suivi · crédits IAHome.',
    primaryCta: homeHeroAppliPrimaryCta('qrcodes'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-pdf',
    appliId: 'pdf',
    eyebrow: 'Essentiel · Documents',
    headline: 'PDF + IA,',
    headlineAccent: 'fusionnez, convertissez, résumez.',
    subheadline:
      'Traitez vos PDF depuis le navigateur : compression, conversion, signature ou aide à la lecture — sans installer de suite bureautique.',
    oneLiner: 'Outils document · crédits IAHome · PC ou mobile.',
    primaryCta: homeHeroAppliPrimaryCta('pdf'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-cv-generator',
    appliId: 'cv-generator',
    eyebrow: 'Appli IA · Emploi',
    headline: 'CV IA,',
    headlineAccent: 'optimisé ATS en quelques minutes.',
    subheadline:
      'Importez un CV ou LinkedIn, adaptez le contenu au poste et exportez un PDF professionnel avec l’assistant IAHome.',
    oneLiner: 'CV · lettre de motivation · export PDF.',
    primaryCta: homeHeroAppliPrimaryCta('cv-generator'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-favoris',
    appliId: 'favoris',
    eyebrow: 'Productivité · Dashboard perso',
    headline: 'Favoris IAHome,',
    headlineAccent: 'vos liens organisés avec l’IA.',
    subheadline:
      'Classez sites, ressources et outils par catégories, synchronisés avec votre compte iahome.fr et un assistant intégré.',
    oneLiner: 'Liens · catégories · assistant IA.',
    primaryCta: homeHeroAppliPrimaryCta('favoris'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
  {
    id: 'appli-hi3dgen',
    appliId: 'hi3dgen',
    eyebrow: 'Appli IA · 3D',
    headline: 'Hi3DGen,',
    headlineAccent: 'de l’image au modèle 3D.',
    subheadline:
      'Générez des maquettes 3D à partir de photos pour prototypage ou impression — pipeline GPU hébergé sur IAHome.',
    oneLiner: 'Image → mesh · ComfyUI · makers & pros.',
    primaryCta: homeHeroAppliPrimaryCta('hi3dgen'),
    secondaryCta: HOME_HERO_APPLI_CTA_SECONDARY,
    visual: 'appli',
  },
];
