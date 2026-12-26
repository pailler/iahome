import { useState } from 'react';
import { useTokenContext } from '../contexts/TokenContext';
import { getHunyuan3dAppUrl } from '../utils/hunyuan3dAppUrl';
import { isBrowserLocalIahomeDev } from '../utils/isBrowserLocalIahomeDev';

interface ModuleAccessUser {
  id: string;
  email?: string | null;
}

interface UseModuleAccessOptions {
  user: ModuleAccessUser | null;
  moduleId: string;
  moduleTitle: string;
  tokenCost?: number;
}

export function useModuleAccess({ user, moduleId, moduleTitle, tokenCost: _tokenCost = 10 }: UseModuleAccessOptions) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { refreshTokens } = useTokenContext();

  const handleAccess = async (onAccessGranted?: (url: string) => void, onAccessDenied?: (reason: string) => void) => {
    if (!user) {
      setError('Vous devez être connecté');
      onAccessDenied?.('Non connecté');
      return;
    }

    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Un seul débit côté serveur : generate-access-token (identique à ModuleAccessButton / carte module).
      const normalizedModuleId = (moduleId || '').trim().toLowerCase();
      const tokenResponse = await fetch('/api/generate-access-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          userEmail: user.email,
          moduleId: normalizedModuleId,
        }),
      });

      if (!tokenResponse.ok) {
        const errBody = await tokenResponse.json().catch(() => ({}));
        const msg =
          (errBody && (errBody.error as string)) ||
          `Erreur génération token (${tokenResponse.status})`;
        setError(msg);
        onAccessDenied?.(msg);
        return;
      }

      const tokenData = await tokenResponse.json();
      
      // Mapping des modules vers leurs sous-domaines publics
      // En développement : utiliser localhost si disponible
      // En production : utiliser les sous-domaines publics
      const isDevelopment = isBrowserLocalIahomeDev();
      
      // Mapping des module_id (numériques ou slugs) vers les slugs
      const moduleIdMapping: { [key: string]: string } = {
        '1': 'pdf',      // PDF+ -> pdf
        '2': 'metube',   // MeTube -> metube
        '3': 'librespeed', // LibreSpeed -> librespeed
        '4': 'psitransfer', // PsiTransfer -> psitransfer
        '5': 'qrcodes',  // QR Codes -> qrcodes
        '7': 'stablediffusion', // Stable Diffusion -> stablediffusion
        '8': 'ruinedfooocus', // Ruined Fooocus -> ruinedfooocus
        '10': 'comfyui', // ComfyUI -> comfyui
        'home-assistant': 'home-assistant', // Home Assistant -> home-assistant
        'meeting-reports': 'meeting-reports', // Meeting Reports -> meeting-reports
        'hunyuan3d': 'hunyuan3d', // Hunyuan 3D -> hunyuan3d
        'prompt-generator': 'prompt-generator', // Générateur de prompts -> prompt-generator
        'cv-generator': 'cv-generator',
        'apprendre-autrement': 'apprendre-autrement', // Apprendre Autrement -> apprendre-autrement
        'photomaker': 'photomaker', // PhotoMaker -> photomaker
        'animagine-xl': 'animagine-xl', // Animagine XL -> animagine-xl
        'florence-2': 'florence-2', // Florence-2 -> florence-2
        'birefnet': 'birefnet', // BiRefNet -> birefnet
        'musetalk': 'musetalk',
        'photobooth': 'photobooth', // Photobooth -> photobooth
        'vote': 'vote',
        'reveil-intelligent': 'reveil-intelligent',
        'sentinelle-numerique': 'sentinelle-numerique', // Sentinelle Numérique
      };
      
      const moduleSubdomains: Record<string, string> = {
        'librespeed': isDevelopment ? 'http://localhost:8085' : 'https://librespeed.iahome.fr',
        'metube': isDevelopment ? 'http://localhost:3000/metube' : 'https://iahome.fr/metube',
        'pdf': 'https://pdf.iahome.fr',
        'qrcodes': isDevelopment ? 'http://localhost:7006' : 'https://qrcodes.iahome.fr',
        'whisper': 'https://whisper.iahome.fr',
        'comfyui': 'https://comfyui.iahome.fr',
        // Meeting Reports : localhost:3050 en dev, meeting-reports.iahome.fr en prod
        'meeting-reports': isDevelopment ? 'http://localhost:3050' : 'https://meeting-reports.iahome.fr',
        // App via passerelle Next (landing SEO reste ruinedfooocus.iahome.fr)
        'ruinedfooocus': '/ruinedfooocus',
        // App via passerelle Next (landing SEO reste stablediffusion.iahome.fr)
        'stablediffusion': '/stablediffusion',
        // App via passerelle Next (landing SEO reste resas.iahome.fr)
        'resas-system': '/resas-system',
        // App via passerelle Next (landing SEO reste apprendre-autrement.iahome.fr)
        'apprendre-autrement': '/apprendre-autrement',
        // Hunyuan 3D (carte) → app Image→3D Hi3DGen sur le domaine principal
        'hunyuan3d': getHunyuan3dAppUrl(),
        // Home Assistant : localhost:8123 en dev, homeassistant.iahome.fr en prod
        'home-assistant': isDevelopment ? 'http://localhost:8123' : 'https://homeassistant.iahome.fr',
        // Générateur de prompts : utiliser directement l'URL de production (via Traefik)
        'prompt-generator': 'https://prompt-generator.iahome.fr',
        'cv-generator': 'https://cv.iahome.fr',
        // Détecteur de Contenu IA : sur le domaine principal
        'ai-detector': '/ai-detector',
        // Sentinelle Numérique : guide cybersécurité (indépendant du détecteur IA)
        'sentinelle-numerique': isDevelopment ? 'http://localhost:3000/sentinelle-numerique' : 'https://iahome.fr/sentinelle-numerique',
        // PhotoMaker : sous-domaine comme les autres modules IA
        'photomaker': isDevelopment ? 'http://localhost:7881' : 'https://photomaker.iahome.fr',
        // Animagine XL : sous-domaine comme les autres modules IA (port 7881)
        'animagine-xl': isDevelopment ? 'http://localhost:7881' : 'https://animaginexl.iahome.fr',
        // Florence-2 : sous-domaine comme les autres modules IA
        'florence-2': isDevelopment ? 'http://127.0.0.1:7884' : 'https://florence2.iahome.fr',
        // BiRefNet : sous-domaine comme les autres modules IA
        'birefnet': isDevelopment ? 'http://127.0.0.1:7882' : 'https://birefnet.iahome.fr',
        'musetalk': isDevelopment ? 'http://localhost:7886' : 'https://musetalk.iahome.fr',
        'photo-vivante': isDevelopment ? 'http://localhost:7887' : 'https://photo-vivante.iahome.fr',
        // Photobooth : sous-domaine dedie
        'photobooth': isDevelopment ? 'http://localhost:7885' : 'https://iahome.fr/photobooth',
        'psitransfer': isDevelopment ? 'http://localhost:3000/psitransfer' : 'https://iahome.fr/psitransfer',
        // Vote en ligne : service Express dédié (Docker / local)
        'vote': isDevelopment ? 'http://localhost:7890' : 'https://vote.iahome.fr',
        // Réveil intelligent : passerelle Next (landing SEO reveil.iahome.fr)
        'reveil-intelligent': '/reveil',
      };
      
      // Convertir module_id numérique en slug si nécessaire
      const slug = moduleIdMapping[normalizedModuleId] || normalizedModuleId;
      
      // Obtenir l'URL du sous-domaine pour ce module
      const moduleUrl = moduleSubdomains[slug];
      
      if (!moduleUrl) {
        console.error(`❌ Module non trouvé - moduleId: ${moduleId}, slug: ${slug}, mapping disponible:`, Object.keys(moduleSubdomains));
        throw new Error(`Module ${moduleId} non trouvé`);
      }
      
      const u = new URL(
        moduleUrl,
        typeof window !== 'undefined' ? window.location.origin : 'https://iahome.fr'
      );
      u.searchParams.set('token', tokenData.token);
      const directUrl = u.toString();

      console.log(`🔗 ${moduleTitle}: Accès sous-domaine avec JWT (worker + gate si MuseTalk):`, directUrl);
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      
      onAccessGranted?.(directUrl);
      await refreshTokens();
    } catch (err) {
      console.error(`❌ ${moduleTitle}: Erreur inattendue:`, err);
      setError('Une erreur inattendue est survenue.');
      onAccessDenied?.('Erreur inattendue');
    } finally {
      setIsLoading(false);
    }
  };

  return {
    handleAccess,
    isLoading,
    error
  };
}


