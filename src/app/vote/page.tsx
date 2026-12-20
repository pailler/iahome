'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { consumeStashedModuleToken } from '@/utils/moduleAppUrl';

export default function VoteAppPage() {
  const router = useRouter();
  const [tokenValidated, setTokenValidated] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [embedSrc, setEmbedSrc] = useState<string | null>(null);

  useEffect(() => {
    const validateToken = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const token = consumeStashedModuleToken('vote') || urlParams.get('token');

      if (!token) {
        router.replace('/card/vote');
        return;
      }

      try {
        const response = await fetch('/api/validate-internal-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, moduleId: 'vote' }),
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          setTokenError((errorData as { error?: string }).error || 'Token invalide. Ouvrez Vote depuis votre espace IAHome.');
          return;
        }

        setEmbedSrc(`/vote/embed?token=${encodeURIComponent(token)}`);
        setTokenValidated(true);
        window.history.replaceState({}, document.title, `${window.location.pathname}?token=${encodeURIComponent(token)}`);
      } catch {
        setTokenError('Erreur lors de la validation du token. Veuillez réessayer.');
      }
    };
    void validateToken();
  }, [router]);

  if (tokenError) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md text-center bg-slate-900 border border-slate-700 rounded-xl p-6">
          <p className="font-semibold text-red-300 mb-2">Accès refusé</p>
          <p className="text-slate-300 mb-4">{tokenError}</p>
          <button type="button" onClick={() => router.push('/card/vote')} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-lg">
            Retour à Vote
          </button>
        </div>
      </div>
    );
  }

  if (!tokenValidated || !embedSrc) {
    return (
      <div className="min-h-screen bg-slate-950 text-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-400 mb-4" />
          <p>Vérification de l&apos;accès Vote…</p>
        </div>
      </div>
    );
  }

  return <iframe title="Vote IAHome" src={embedSrc} className="fixed inset-0 w-full h-full border-0 bg-white" allow="clipboard-write; fullscreen" />;
}
