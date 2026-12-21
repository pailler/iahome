'use client';

import { useEffect, useState } from 'react';

export default function Dashboard() {
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('ready');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const validate = async () => {
      const token =
        new URLSearchParams(window.location.search).get('token') ??
        sessionStorage.getItem('favoris-token') ??
        localStorage.getItem('favoris-token');

      if (!token) {
        setStatus('error');
        setMessage('Token d’accès requis.');
        return;
      }

      const response = await fetch('/api/auth/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        setStatus('error');
        setMessage('Accès refusé.');
        return;
      }

      sessionStorage.setItem('favoris-token', token);
      localStorage.setItem('favoris-token', token);
      setStatus('ready');
    };

    validate().catch(() => {
      setStatus('error');
      setMessage('Erreur de validation.');
    });
  }, []);

  if (status === 'loading') {
    return <main style={{ padding: 24 }}>{message}</main>;
  }

  if (status === 'error') {
    return <main style={{ padding: 24 }}>{message}</main>;
  }

  return (
    <main style={{ padding: 24, minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <h1>Favoris IAHome</h1>
      <p>Votre dashboard Favoris est prêt.</p>
    </main>
  );
}
