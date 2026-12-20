import { NextResponse } from 'next/server';
import cardAccessManifest from '@/data/card-access-manifest.json';

export const dynamic = 'force-dynamic';

const LANDING_NAMES: Record<string, string> = {
  administration: 'Administration',
  'ai-detector': 'Détecteur IA',
  'animagine-xl': 'Animagine XL',
  'apprendre-autrement': 'Apprendre autrement',
  birefnet: 'BirefNet',
  'code-learning': 'Apprendre à coder',
  cogstudio: 'CogStudio',
  comfyui: 'ComfyUI',
  'cv-generator': 'Générateur de CV',
  'florence-2': 'Florence 2',
  hi3dgen: 'Hi3DGen',
  'home-assistant': 'Home Assistant',
  hunyuan3d: 'Hunyuan3D',
  librespeed: 'LibreSpeed',
  'meeting-reports': 'Meeting Reports',
  metube: 'MeTube',
  musetalk: 'MuseTalk',
  pdf: 'PDF+',
  'photo-vivante': 'Photo vivante',
  photobooth: 'Photobooth',
  photomaker: 'PhotoMaker',
  'prompt-generator': 'Générateur de prompts',
  psitransfer: 'PsiTransfer',
  qrcodes: 'QR Codes',
  'resas-system': 'Resas System',
  reveil: 'Réveil',
  'reveil-intelligent': 'Réveil intelligent',
  ruinedfooocus: 'RuinedFooocus',
  'sentinelle-numerique': 'Sentinelle numérique',
  stablediffusion: 'Stable Diffusion',
  tts: 'TTS',
  'voice-isolation': 'Isolation vocale',
  vote: 'Vote',
  whisper: 'Whisper',
};

const PUBLIC_LANDING_ORIGINS: Record<string, string> = {
  administration: 'https://administration.iahome.fr',
  'apprendre-autrement': 'https://apprendre-autrement.iahome.fr',
  birefnet: 'https://birefnet.iahome.fr',
  'code-learning': 'https://code-learning.iahome.fr',
  'florence-2': 'https://florence2.iahome.fr',
  'home-assistant': 'https://homeassistant.iahome.fr',
  metube: 'https://metube.iahome.fr',
  pdf: 'https://pdf.iahome.fr',
  photobooth: 'https://photobooth.iahome.fr',
  psitransfer: 'https://psitransfer.iahome.fr',
  qrcodes: 'https://qrcodes.iahome.fr',
  'resas-system': 'https://resas.iahome.fr',
  reveil: 'https://reveil.iahome.fr',
  ruinedfooocus: 'https://ruinedfooocus.iahome.fr',
  stablediffusion: 'https://stablediffusion.iahome.fr',
  tts: 'https://tts.iahome.fr',
};

export async function GET() {
  const landings = cardAccessManifest.entries
    .filter((entry) => entry.hasCardPage)
    .map((entry) => ({
      slug: entry.slug,
      name: LANDING_NAMES[entry.slug] || entry.slug,
      url: PUBLIC_LANDING_ORIGINS[entry.slug] || `https://iahome.fr/card/${entry.slug}`,
    }));

  const results = await Promise.all(
    landings.map(async (landing) => {
      const startedAt = Date.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(landing.url, {
          method: 'GET',
          cache: 'no-store',
          redirect: 'follow',
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const statusCode = response.status;
        return {
          ...landing,
          isValid: statusCode >= 200 && statusCode < 400,
          statusCode,
          responseTime: Date.now() - startedAt,
          isCloudflareError: statusCode === 403 || statusCode === 502 || statusCode === 503 || statusCode >= 520,
        };
      } catch (error) {
        return {
          ...landing,
          isValid: false,
          statusCode: 0,
          errorMessage: error instanceof Error ? error.message : 'Erreur réseau',
          responseTime: Date.now() - startedAt,
          isCloudflareError: false,
        };
      }
    })
  );

  const okCount = results.filter((item) => item.isValid).length;
  return NextResponse.json({
    okCount,
    failCount: results.length - okCount,
    results,
  });
}
