'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function QRCodesPage() {
  const [accessToken, setAccessToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setAccessToken(new URLSearchParams(window.location.search).get('token'));
  }, []);

  if (accessToken === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center px-6">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Vérification de l’accès…</p>
        </div>
      </div>
    );
  }

  if (!accessToken) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50 px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900">Accès requis</h1>
          <p className="mt-2 text-gray-600">Connectez-vous depuis la fiche QR Codes pour ouvrir l’application.</p>
          <Link href="/card/qrcodes" className="mt-5 inline-block rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
            Ouvrir la fiche QR Codes
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <iframe
        src={`/qrcodes/template.html?token=${encodeURIComponent(accessToken)}`}
        className="w-full h-screen border-0"
        title="QR Codes Generator"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      />
    </div>
  );
}