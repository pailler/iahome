/** Normalisation d’ID module (partagé client/serveur, sans dépendances Node). */
export function normalizeModuleIdForAccessJwt(moduleId: string): string {
  const raw = (moduleId || '').trim().toLowerCase();
  const aliases: Record<string, string> = {
    '8': 'ruinedfooocus',
    animaginexl: 'animagine-xl',
    florence2: 'florence-2',
    homeassistant: 'home-assistant',
    ia_generator: 'ai-detector',
    iagenerator: 'ai-detector',
    sentinellenumerique: 'sentinelle-numerique',
  };
  return aliases[raw] || raw;
}