'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  PARTICULIERS_AIDE_CHANNELS,
  PARTICULIERS_BLOCKAGE_TYPES,
  PARTICULIERS_DEVICES,
  PARTICULIERS_HERO_IMAGE,
  PARTICULIERS_URGENCY_LEVELS,
  PARTICULIERS_WHAT_WE_DO,
} from '@/utils/particuliersMarketing';
import { IAHOME_PUBLIC_CONTACT_EMAIL } from '@/utils/siteNavigation';

type Step = 1 | 2 | 3;

/** Lisibilité mobile : texte sombre explicite (dark mode système sinon texte clair sur fond blanc). */
const fieldClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 caret-gray-900 placeholder:text-gray-500 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30';

const choiceButtonClass = (selected: boolean) =>
  `px-3 py-2 rounded-lg border text-sm text-left text-gray-900 ${
    selected ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-gray-300 bg-white'
  }`;

export default function ParticuliersAideWizard() {
  const [step, setStep] = useState<Step>(1);
  const [device, setDevice] = useState('');
  const [blockages, setBlockages] = useState<string[]>([]);
  const [urgency, setUrgency] = useState('');
  const [channel, setChannel] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const step1Valid = device && blockages.length > 0 && urgency;
  const step3Valid = name.trim() && email.trim() && details.trim();

  const selectedChannel = useMemo(
    () => PARTICULIERS_AIDE_CHANNELS.find((c) => c.id === channel),
    [channel],
  );

  const toggleBlockage = (id: string) => {
    setBlockages((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async () => {
    if (!step3Valid) return;
    setStatus('loading');
    setErrorMessage('');
    try {
      const res = await fetch('/api/particuliers-aide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device, blockages, urgency, channel, name, email, phone, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Envoi impossible');
      setStatus('success');
    } catch (e) {
      setStatus('error');
      setErrorMessage(e instanceof Error ? e.message : 'Erreur inattendue');
    }
  };

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-24 pb-16 px-4 text-gray-900">
        <div className="max-w-xl mx-auto rounded-2xl bg-white border border-green-200 p-8 text-center shadow-lg">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Demande envoyée</h1>
          <p className="text-gray-600 mb-6">
            Nous vous enverrons par e-mail une proposition indicative de rendez-vous, durée et tarif.
          </p>
          <Link href="/" className="text-blue-700 font-semibold underline">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20 pb-16 text-gray-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-10 items-center mb-12">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Aide informatique pour particuliers
            </h1>
            <p className="text-lg text-gray-600 mb-4">
              Formulaire guidé : diagnostic, choix visio / téléphone / domicile, proposition par e-mail — sans compte
              IAHome.
            </p>
            <p className="text-sm text-gray-500">
              Contact :{' '}
              <a className="text-blue-700 underline" href={`mailto:${IAHOME_PUBLIC_CONTACT_EMAIL}`}>
                {IAHOME_PUBLIC_CONTACT_EMAIL}
              </a>
            </p>
          </div>
          <div className="relative h-56 sm:h-72 rounded-2xl overflow-hidden shadow-lg border border-blue-100">
            <Image src={PARTICULIERS_HERO_IMAGE} alt="" fill className="object-cover" priority />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <div className="rounded-2xl border border-green-200 bg-green-50/80 p-6">
            <h2 className="font-bold text-green-900 mb-3">Ce que nous faisons</h2>
            <ul className="space-y-2 text-green-900 text-sm">
              {PARTICULIERS_WHAT_WE_DO.helps.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-6">
            <h2 className="font-bold text-amber-900 mb-3">Hors intervention</h2>
            <ul className="space-y-2 text-amber-900 text-sm">
              {PARTICULIERS_WHAT_WE_DO.excludes.map((item) => (
                <li key={item}>✗ {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div
          className="rounded-2xl border border-gray-100 bg-white p-6 text-gray-900 shadow-xl sm:p-8 [color-scheme:light]"
          style={{ colorScheme: 'light' }}
        >
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-900">Cerner votre blocage</h2>
              <div className="flex flex-wrap gap-2">
                {PARTICULIERS_DEVICES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDevice(d.id)}
                    className={choiceButtonClass(device === d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {PARTICULIERS_BLOCKAGE_TYPES.map((b) => (
                  <label key={b.id} className="flex gap-2 text-sm text-gray-800">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                      checked={blockages.includes(b.id)}
                      onChange={() => toggleBlockage(b.id)}
                    />
                    <span>{b.label}</span>
                  </label>
                ))}
              </div>
              <div className="space-y-2">
                {PARTICULIERS_URGENCY_LEVELS.map((u) => (
                  <label key={u.id} className="flex gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="urgency"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                      checked={urgency === u.id}
                      onChange={() => setUrgency(u.id)}
                    />
                    <span>{u.label}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={!step1Valid}
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40"
              >
                Continuer — choisir mon canal d&apos;aide
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-900">Choisissez votre canal</h2>
              <div className="grid sm:grid-cols-3 gap-4">
                {PARTICULIERS_AIDE_CHANNELS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChannel(c.id)}
                    className={`text-left rounded-xl border-2 p-4 text-gray-900 ${
                      channel === c.id ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="font-bold text-gray-900">{c.label}</div>
                    <div className="text-sm text-gray-700">{c.duration}</div>
                    <div className="text-blue-700 font-semibold">{c.priceLabel}</div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900"
                >
                  Retour
                </button>
                <button
                  type="button"
                  disabled={!channel}
                  onClick={() => setStep(3)}
                  className="px-6 py-3 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40"
                >
                  Continuer
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Vos coordonnées</h2>
              {selectedChannel && (
                <p className="text-sm text-gray-600">
                  Canal : {selectedChannel.label} ({selectedChannel.priceLabel} indicatif)
                </p>
              )}
              <input
                className={fieldClass}
                placeholder="Nom *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
              <input
                className={fieldClass}
                placeholder="E-mail *"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              <input
                className={fieldClass}
                placeholder="Téléphone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
              <textarea
                className={fieldClass}
                rows={5}
                placeholder="Décrivez le problème *"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
              {status === 'error' && <p className="text-red-600 text-sm">{errorMessage}</p>}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900"
                >
                  Retour
                </button>
                <button
                  type="button"
                  disabled={!step3Valid || status === 'loading'}
                  onClick={handleSubmit}
                  className="px-6 py-3 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-40"
                >
                  {status === 'loading' ? 'Envoi…' : 'Envoyer ma demande'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}