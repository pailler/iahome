import { CNFPT_INSPIRED_FORMATION } from '@/data/cnfptInspiredFormation';
import { COLLECTIVITES_GENERALISTE_FORMATION } from '@/data/collectivitesGeneralisteFormation';
import { HOME_FEATURED_FORMATION } from '@/data/homeFeaturedFormation';
import { TINKERCAD_IMPRESSION_3D_FORMATION } from '@/data/tinkercadImpression3dFormation';
import { REALITE_VIRTUELLE_QUEST_FORMATION } from '@/data/realiteVirtuelleQuestFormation';
import { IMPRESSION_3D_DEBUTANT_FORMATION } from '@/data/impression3dDebutantFormation';
import { QUOTIDIEN_IA_FORMATION } from '@/data/quotidienIaFormation';
import { CLAUDE_COWORK_FORMATION } from '@/data/claudeCoworkFormation';

export type HomeHeroFormationVisual =
  | 'assistant-ia'
  | 'claude-cowork'
  | 'collectivites-cnfpt'
  | 'collectivites-generaliste'
  | 'impression-3d-tinkercad'
  | 'impression-3d-debutant'
  | 'quotidien-ia'
  | 'realite-virtuelle-meta-quest';

export type FormationHeroBundle =
  | typeof HOME_FEATURED_FORMATION
  | typeof CNFPT_INSPIRED_FORMATION
  | typeof COLLECTIVITES_GENERALISTE_FORMATION
  | typeof TINKERCAD_IMPRESSION_3D_FORMATION
  | typeof IMPRESSION_3D_DEBUTANT_FORMATION
  | typeof QUOTIDIEN_IA_FORMATION
  | typeof REALITE_VIRTUELLE_QUEST_FORMATION
  | typeof CLAUDE_COWORK_FORMATION;

export function resolveFormationHero(visual: HomeHeroFormationVisual): FormationHeroBundle {
  if (visual === 'collectivites-cnfpt') return CNFPT_INSPIRED_FORMATION;
  if (visual === 'collectivites-generaliste') return COLLECTIVITES_GENERALISTE_FORMATION;
  if (visual === 'impression-3d-tinkercad') return TINKERCAD_IMPRESSION_3D_FORMATION;
  if (visual === 'impression-3d-debutant') return IMPRESSION_3D_DEBUTANT_FORMATION;
  if (visual === 'quotidien-ia') return QUOTIDIEN_IA_FORMATION;
  if (visual === 'claude-cowork') return CLAUDE_COWORK_FORMATION;
  if (visual === 'realite-virtuelle-meta-quest') return REALITE_VIRTUELLE_QUEST_FORMATION;
  return HOME_FEATURED_FORMATION;
}

export const FORMATION_HERO_THEMES: Record<
  HomeHeroFormationVisual,
  { pulse: string; bounce: string; ring: string }
> = {
  'collectivites-generaliste': {
    pulse: 'bg-amber-300/50',
    bounce: 'bg-orange-300/50',
    ring: 'ring-amber-200/60',
  },
  'collectivites-cnfpt': {
    pulse: 'bg-blue-300/50',
    bounce: 'bg-indigo-300/50',
    ring: 'ring-blue-200/60',
  },
  'assistant-ia': {
    pulse: 'bg-yellow-300/50',
    bounce: 'bg-teal-300/50',
    ring: 'ring-green-200/60',
  },
  'impression-3d-tinkercad': {
    pulse: 'bg-cyan-300/50',
    bounce: 'bg-teal-300/50',
    ring: 'ring-cyan-200/60',
  },
  'realite-virtuelle-meta-quest': {
    pulse: 'bg-purple-300/50',
    bounce: 'bg-violet-300/50',
    ring: 'ring-purple-200/60',
  },
  'impression-3d-debutant': {
    pulse: 'bg-orange-300/50',
    bounce: 'bg-amber-300/50',
    ring: 'ring-orange-200/60',
  },
  'quotidien-ia': {
    pulse: 'bg-rose-300/50',
    bounce: 'bg-pink-300/50',
    ring: 'ring-rose-200/60',
  },
  'claude-cowork': {
    pulse: 'bg-stone-300/50',
    bounce: 'bg-amber-300/50',
    ring: 'ring-stone-200/60',
  },
};
