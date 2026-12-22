'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { consumeStashedModuleToken } from '@/utils/moduleAppUrl';
import { FAVORIS_KARAKEEP_ENTRY_URL } from '@/utils/productLandingHosts';

/** Pont dev / anciens liens : redirige vers Karakeep sur favoris.iahome.fr (pas d’iframe). */
export default function FavorisAppPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const urlParams = new URLSearchParams(window.location.search);
    const token = consumeStashedModuleToken('favoris') || urlParams.get('token');

    if (!token) {
      router.replace('/card/favoris');
      return;
    }

    const target = new URL(FAVORIS_KARAKEEP_ENTRY_URL);
    target.searchParams.set('token', token);
    window.location.replace(target.toString());
  }, [router]);

  return (
    <div className="min-h-screen bg-violet-950 text-violet-100 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-amber-300 mb-4" />
        <p>Ouverture de Favoris sur favoris.iahome.fr…</p>
      </div>
    </div>
  );
}