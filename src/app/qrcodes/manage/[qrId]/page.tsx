'use client';

import { useEffect, useState } from 'react';

export default function ManageQRCodePage({ params }: { params: Promise<{ qrId: string }> }) {
  const [qrId, setQrId] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    params.then(({ qrId: id }) => setQrId(id));
  }, [params]);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

  useEffect(() => {
    if (!qrId || !token) return;

    fetch(`/api/qr/manage/${encodeURIComponent(qrId)}?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'QR Code introuvable');
        setName(result.name || '');
        setUrl(result.url || '');
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, [qrId, token]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!qrId || !token) return;
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch(`/api/qr/manage/${encodeURIComponent(qrId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, url, token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Modification impossible');
      setUrl(result.url || url);
      setName(result.name || name);
      setMessage('QR Code modifié avec succès');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Modification impossible');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-gray-900">Modifier mon QR Code</h1>

        {loading ? (
          <p className="mt-6 text-gray-600">Chargement…</p>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={submit}>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-gray-700">Nom</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-gray-700">URL de destination</span>
              <input
                type="url"
                required
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            {message && <p className="text-sm font-medium text-gray-700">{message}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
