'use client';

import { useEffect, useState } from 'react';

export default function LibreSpeedPage() {
  const [tokenValidated, setTokenValidated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      window.location.replace('https://iahome.fr/account?error=no_token');
      return;
    }

    fetch('/api/validate-internal-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, moduleId: 'librespeed' }),
    })
      .then(async (response) => {
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || 'Acces LibreSpeed refuse');
        }
        setTokenValidated(true);
      })
      .catch((validationError) => {
        setError(validationError instanceof Error ? validationError.message : 'Acces LibreSpeed refuse');
      });
  }, []);

  if (error) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold">Acces LibreSpeed indisponible</p>
          <p className="mt-2 text-slate-300">{error}</p>
        </div>
      </main>
    );
  }

  if (!tokenValidated) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <p>Verification de l&apos;acces...</p>
      </main>
    );
  }

  return (
    <iframe
      title="LibreSpeed"
      src="/api/librespeed-proxy/stability.html"
      className="fixed inset-0 z-[9999] h-screen w-screen border-0 bg-white"
      allow="fullscreen"
    />
  );
}
