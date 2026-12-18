import { NextResponse } from 'next/server';

const LANDINGS = [
  { slug: 'metube', name: 'MeTube', url: 'https://metube.iahome.fr' },
  { slug: 'apprendre-autrement', name: 'Apprendre autrement', url: 'https://apprendre-autrement.iahome.fr' },
  { slug: 'home-assistant', name: 'Home Assistant', url: 'https://homeassistant.iahome.fr' },
  { slug: 'qrcodes', name: 'QR Codes', url: 'https://qrcodes.iahome.fr' },
  { slug: 'pdf', name: 'PDF+', url: 'https://pdf.iahome.fr' },
  { slug: 'psitransfer', name: 'PsiTransfer', url: 'https://psitransfer.iahome.fr' },
  { slug: 'reveil', name: 'Reveil intelligent', url: 'https://reveil.iahome.fr' },
];

export async function GET() {
  const results = [];

  for (const landing of LANDINGS) {
    const startedAt = Date.now();
    try {
      const response = await fetch(landing.url, {
        method: 'GET',
        cache: 'no-store',
        redirect: 'follow',
      });
      results.push({
        ...landing,
        isValid: response.status >= 200 && response.status < 400,
        statusCode: response.status,
        responseTime: Date.now() - startedAt,
        isCloudflareError: response.status === 403 || response.status === 503,
      });
    } catch (error) {
      results.push({
        ...landing,
        isValid: false,
        statusCode: 0,
        errorMessage: error instanceof Error ? error.message : 'Erreur réseau',
        responseTime: Date.now() - startedAt,
        isCloudflareError: false,
      });
    }
  }

  const okCount = results.filter((item) => item.isValid).length;
  return NextResponse.json({
    okCount,
    failCount: results.length - okCount,
    results,
  });
}
