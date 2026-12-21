'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { consumeStashedModuleToken } from '@/utils/moduleAppUrl';

export default function FavorisAppPage() {
  const router = useRouter();
  const [tokenValidated, setTokenValidated] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  useEffect(() => {
    const validateToken = async () => {
      if (typeof window === 'undefined') return;

      const urlParams = new URLSearchParams(window.location.search);
      const token = consumeStashedModuleToken('favoris') || urlParams.get('token');

      if (!token) {
        router.replace('/card/favoris');
        return;
      }

      try {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 15000);
        let response: Response;
        try {
          response = await fetch('/api/validate-internal-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, moduleId: 'favoris' }),
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          setTokenError(
            (errorData as { error?: string }).error ||
              'Token invalide ou expire. Ouvrez Favoris depuis votre espace IAHome.'
          );
          return;
        }

        setTokenValidated(true);
        window.location.replace(
          `https://favoris.iahome.fr/dashboard?token=${encodeURIComponent(token)}`
        );
      } catch (error) {
        setTokenError(
          error instanceof DOMException && error.name === 'AbortError'
            ? 'Validation trop longue. Rechargez la page ou ouvrez Favoris depuis la fiche IAHome.'
            : 'Erreur lors de la validation du token. Veuillez reessayer.'
        );
      }
    };

    void validateToken();
  }, [router]);

  if (tokenError) {
    return (
      <div className="min-h-screen bg-violet-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md text-center bg-violet-900 border border-violet-700 rounded-xl p-6">
          <p className="font-semibold text-amber-300 mb-2">Acces refuse</p>
          <p className="text-violet-100 mb-4">{tokenError}</p>
          <button
            type="button"
            onClick={() => router.push('/card/favoris')}
            className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 rounded-lg"
          >
            Retour a Favoris
          </button>
        </div>
      </div>
    );
  }

  if (!tokenValidated) {
    return (
      <div className="min-h-screen bg-violet-950 text-violet-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-amber-300 mb-4" />
          <p>Verification de l&apos;acces Favoris...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-violet-950 text-violet-100 flex items-center justify-center">
      <p>Ouverture de Favoris...</p>
    </div>
  );
}
