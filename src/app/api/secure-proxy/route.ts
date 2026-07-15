import { NextRequest, NextResponse } from 'next/server';

const MODULES_CONFIG: Record<string, {
  id: number;
  url: string;
  credentials: { username: string; password: string };
  name: string;
}> = {
  '1': {
    id: 1,
    url: process.env.STABLEDIFFUSION_URL || 'https://stablediffusion.regispailler.fr',
    credentials: {
      username: process.env.STABLEDIFFUSION_USERNAME || 'admin',
      password: process.env.STABLEDIFFUSION_PASSWORD || 'Rasulova75',
    },
    name: 'Stable Diffusion',
  },
  '2': {
    id: 2,
    url: process.env.IATUBE_URL || 'https://iatube.regispailler.fr',
    credentials: {
      username: process.env.IATUBE_USERNAME || 'admin',
      password: process.env.IATUBE_PASSWORD || 'Rasulova75',
    },
    name: 'IA Tube',
  },
  '3': {
    id: 3,
    url: process.env.METUBE_URL || 'https://iametube.regispailler.fr',
    credentials: {
      username: process.env.METUBE_USERNAME || 'admin',
      password: process.env.METUBE_PASSWORD || 'Rasulova75',
    },
    name: 'IA Metube',
  },
};

const MODULE_NAMES: Record<string, string> = {
  stablediffusion: '1',
  iatube: '2',
  iametube: '3',
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const moduleId = searchParams.get('id');
    const moduleName = searchParams.get('module');

    let targetModule = null;

    if (moduleId && MODULES_CONFIG[moduleId]) {
      targetModule = MODULES_CONFIG[moduleId];
    } else if (moduleName && MODULE_NAMES[moduleName]) {
      targetModule = MODULES_CONFIG[MODULE_NAMES[moduleName]];
    }

    if (!targetModule) {
      return NextResponse.json(
        { error: 'Module non trouvé' },
        { status: 404 }
      );
    }

    const credentials = Buffer.from(
      `${targetModule.credentials.username}:${targetModule.credentials.password}`
    ).toString('base64');

    const response = await fetch(targetModule.url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${credentials}`,
        'User-Agent': 'IAHome-Secure-Proxy/2.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        Connection: 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Erreur ${targetModule.name}: ${response.status}` },
        { status: response.status }
      );
    }

    const html = await response.text();
    const modifiedHtml = html.replace(
      '</head>',
      `
      <script>
        window.addEventListener('load', function() {
          setTimeout(function() {
            const usernameInputs = document.querySelectorAll('input[name="username"], input[name="user"], input[type="text"]');
            const passwordInputs = document.querySelectorAll('input[name="password"], input[name="pass"], input[type="password"]');

            if (usernameInputs.length > 0 && passwordInputs.length > 0) {
              usernameInputs[0].value = '${targetModule.credentials.username}';
              passwordInputs[0].value = '${targetModule.credentials.password}';

              const form = usernameInputs[0].closest('form') || passwordInputs[0].closest('form');
              if (form) {
                setTimeout(function() {
                  form.submit();
                }, 500);
              }
            }
          }, 1000);
        });
      </script>
      </head>
      `
    );

    return new NextResponse(modifiedHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
        'X-Proxy-By': 'IAHome-Secure-Proxy',
        'X-Module-Name': targetModule.name,
        'X-Module-ID': targetModule.id.toString(),
      },
    });
  } catch (error) {
    console.error('Erreur proxy sécurisé:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
