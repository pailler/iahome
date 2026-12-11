import { NextResponse } from 'next/server';
import { checkApplicationUrl } from '@/utils/applicationHealthCheck';

// Liste des landing pages publiques (sous-domaines + pages dédiées).
// Chaque entrée = un point d'entrée public dont on veut vérifier qu'il renvoie 200.
const LANDING_PAGES: { slug: string; name: string; url: string }[] = [
  { slug: 'metube', name: 'MeTube', url: 'https://metube.iahome.fr' },
  { slug: 'home-assistant', name: 'Home Assistant', url: 'https://homeassistant.iahome.fr' },
  { slug: 'animagine-xl', name: 'Animagine XL', url: 'https://animaginexl.iahome.fr' },
  { slug: 'tts', name: 'TTS (Text-to-Speech)', url: 'https://tts.iahome.fr' },
  { slug: 'qrcodes', name: 'QR Codes', url: 'https://qrcodes.iahome.fr' },
  { slug: 'pdf', name: 'PDF', url: 'https://pdf.iahome.fr' },
  { slug: 'psitransfer', name: 'PsiTransfer', url: 'https://psitransfer.iahome.fr' },
  { slug: 'librespeed', name: 'LibreSpeed', url: 'https://librespeed.iahome.fr' },
  { slug: 'whisper', name: 'Whisper', url: 'https://whisper.iahome.fr' },
  { slug: 'stablediffusion', name: 'Stable Diffusion', url: 'https://stablediffusion.iahome.fr' },
  { slug: 'comfyui', name: 'ComfyUI', url: 'https://comfyui.iahome.fr' },
  { slug: 'meeting-reports', name: 'Meeting Reports', url: 'https://meeting-reports.iahome.fr' },
  { slug: 'ruinedfooocus', name: 'RuinedFooocus', url: 'https://ruinedfooocus.iahome.fr' },
  { slug: 'prompt-generator', name: 'Prompt Generator', url: 'https://prompt-generator.iahome.fr' },
  { slug: 'apprendre-autrement', name: 'Apprendre autrement', url: 'https://apprendre-autrement.iahome.fr' },
  { slug: 'voice-isolation', name: 'Voice Isolation', url: 'https://voice-isolation.iahome.fr' },
  { slug: 'photomaker', name: 'PhotoMaker', url: 'https://photomaker.iahome.fr' },
  { slug: 'photobooth', name: 'PhotoBooth', url: 'https://photobooth.iahome.fr' },
  { slug: 'birefnet', name: 'BiRefNet', url: 'https://birefnet.iahome.fr' },
  { slug: 'musetalk', name: 'MuseTalk', url: 'https://musetalk.iahome.fr' },
  { slug: 'photo-vivante', name: 'Photo vivante', url: 'https://photo-vivante.iahome.fr' },
  { slug: 'florence-2', name: 'Florence-2', url: 'https://florence2.iahome.fr' },
  { slug: 'ai-detector', name: 'Détecteur IA', url: 'https://iahome.fr/ai-detector' },
  { slug: 'sentinelle-numerique', name: 'Sentinelle numérique', url: 'https://iahome.fr/sentinelle-numerique' },
  { slug: 'code-learning', name: 'Code Learning', url: 'https://code-learning.iahome.fr' },
];

export const dynamic = 'force-dynamic';

export async function GET() {
  const results = await Promise.all(
    LANDING_PAGES.map(async (page) => {
      const check = await checkApplicationUrl(page.url);
      return { ...page, ...check };
    })
  );

  const okCount = results.filter((r) => r.isValid).length;

  return NextResponse.json({
    success: true,
    count: results.length,
    okCount,
    failCount: results.length - okCount,
    results,
  });
}
