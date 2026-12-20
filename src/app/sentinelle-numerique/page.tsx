'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { consumeStashedModuleToken } from '@/utils/moduleAppUrl';

type ProcedureSection = 'audit' | 'transmission' | 'post-event' | null;

const SECURITY_CHECKLIST = [
  { id: 'password-manager', label: 'Gestionnaire de mots de passe actif', detail: 'Des mots de passe uniques pour chaque compte.' },
  { id: 'passkeys-mfa', label: 'Passkeys ou double authentification', detail: 'Préférez une clé matérielle ou une appli au SMS.' },
  { id: 'updates', label: 'Mises à jour automatiques', detail: 'Système, navigateur, applications et routeur.' },
  { id: 'backup', label: 'Sauvegarde 3-2-1', detail: '3 copies, 2 supports, 1 copie hors domicile.' },
  { id: 'recovery', label: 'Codes de récupération conservés', detail: 'Stockés hors ligne, hors du téléphone principal.' },
  { id: 'email', label: 'Adresse de secours vérifiée', detail: 'Accessible et protégée par 2FA.' },
  { id: 'devices', label: 'Appareils protégés', detail: 'Verrouillage, chiffrement et localisation activés.' },
  { id: 'social', label: 'Paramètres sociaux revus', detail: 'Visibilité, applications connectées et anciens sessions.' },
  { id: 'phishing', label: 'Règles anti-arnaque mémorisées', detail: 'Ne jamais valider un paiement ou un code demandé sans vérification.' },
  { id: 'bank', label: 'Alertes bancaires activées', detail: 'Notifications et limites opérationnelles configurées.' },
  { id: 'legacy', label: 'Plan numérique nommé', detail: 'Mandataire, données prioritaires et volontés documentées.' },
  { id: 'annual', label: 'Révision annuelle planifiée', detail: 'Comptes, sauvegardes, clés et personnes de confiance.' },
] as const;

export default function SentinelleNumeriqueAppPage() {
  const router = useRouter();
  const [expandedSection, setExpandedSection] = useState<ProcedureSection>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [accessStatus, setAccessStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    const validateAccess = async () => {
      const token =
        consumeStashedModuleToken('sentinelle-numerique') ||
        new URLSearchParams(window.location.search).get('token');

      if (!token) {
        setAccessStatus('denied');
        setAccessError('Accès requis depuis la fiche Sentinelle Numérique.');
        return;
      }

      try {
        const response = await fetch('/api/validate-internal-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            moduleId: 'sentinelle-numerique',
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setAccessStatus('denied');
          setAccessError(
            (data as { error?: string }).error ||
              'Jeton invalide ou accès expiré.'
          );
          return;
        }

        setAccessStatus('allowed');
        window.history.replaceState(
          {},
          document.title,
          `${window.location.pathname}?token=${encodeURIComponent(token)}`
        );
      } catch {
        setAccessStatus('denied');
        setAccessError('Impossible de vérifier l’accès. Veuillez réessayer.');
      }
    };

    void validateAccess();
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('sentinelle-security-checklist');
      if (saved) setChecked(JSON.parse(saved));
    } catch {
      // Le checklist reste utilisable sans stockage local.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('sentinelle-security-checklist', JSON.stringify(checked));
    } catch {
      // Ignorer les erreurs de stockage privé/restreint.
    }
  }, [checked]);

  const toggleCheck = (id: string) => {
    setChecked((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const score = Math.round((checked.length / SECURITY_CHECKLIST.length) * 100);

  if (accessStatus === 'checking') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-teal-400 mb-4" />
          <p>Vérification de l&apos;accès Sentinelle Numérique…</p>
        </div>
      </div>
    );
  }

  if (accessStatus === 'denied') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xl">
          <p className="text-xl font-bold text-red-800 mb-2">Accès refusé</p>
          <p className="text-gray-600 mb-5">{accessError}</p>
          <button
            type="button"
            onClick={() => router.push('/card/sentinelle-numerique?openApp=1')}
            className="px-5 py-3 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700"
          >
            Ouvrir depuis la fiche Sentinelle
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-cyan-50/50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Hero */}
        <header className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-white text-4xl mb-6 shadow-lg">
            🛡️
          </div>
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-600 bg-clip-text text-transparent mb-4">
            Sentinelle Numérique
          </h1>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto mb-2">
            Cybersécurité personnelle et processus de fin de vie numérique
          </p>
          <p className="text-gray-600 max-w-xl mx-auto">
            Audit sécurité, plan de transmission et actions post-événement. Idéal pour sécuriser votre patrimoine numérique et organiser sa transmission.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-teal-100 text-teal-800 rounded-full text-sm font-medium">
            <span>10 crédits</span>
            <span className="text-gray-400">•</span>
            <span>par accès</span>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Données mises à jour le 20 décembre 2026 — vérifiez les liens officiels avant toute démarche.
          </p>
        </header>

        <section className="mb-16 grid lg:grid-cols-3 gap-6">
          <article className="lg:col-span-2 bg-white rounded-2xl p-6 md:p-8 shadow-xl border border-teal-100">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Contrôle express</p>
                <h2 className="text-2xl font-bold text-gray-900 mt-1">Votre niveau de préparation numérique</h2>
              </div>
              <div className="w-24 h-24 rounded-full border-8 border-teal-500 flex items-center justify-center bg-teal-50">
                <span className="text-2xl font-bold text-teal-800">{score}%</span>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {SECURITY_CHECKLIST.map((item) => (
                <label
                  key={item.id}
                  className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                    checked.includes(item.id)
                      ? 'border-teal-400 bg-teal-50'
                      : 'border-gray-200 bg-white hover:border-teal-300'
                  }`}
                >
                  <div className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={checked.includes(item.id)}
                      onChange={() => toggleCheck(item.id)}
                      className="mt-1 h-4 w-4 accent-teal-600"
                    />
                    <span>
                      <span className="block font-semibold text-gray-800">{item.label}</span>
                      <span className="block text-sm text-gray-600 mt-1">{item.detail}</span>
                    </span>
                  </div>
                </label>
              ))}
            </div>
            {checked.length > 0 && (
              <button
                type="button"
                onClick={() => setChecked([])}
                className="mt-5 text-sm font-medium text-teal-700 hover:text-teal-900"
              >
                Réinitialiser le contrôle
              </button>
            )}
          </article>

          <aside className="space-y-6">
            <article className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold mb-3">Premiers réflexes</h2>
              <ol className="space-y-3 text-sm text-slate-200">
                <li><strong>1.</strong> Séparez les mots de passe et activez les passkeys ou la 2FA.</li>
                <li><strong>2.</strong> Sauvegardez vos données selon la règle 3-2-1.</li>
                <li><strong>3.</strong> Testez la récupération de vos comptes avant un problème.</li>
              </ol>
            </article>
            <article className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-amber-900 mb-3">En cas d’urgence</h2>
              <ul className="space-y-2 text-sm text-amber-950">
                <li><a className="underline" href="https://www.cybermalveillance.gouv.fr/diagnostic" target="_blank" rel="noopener noreferrer">Cybermalveillance.gouv.fr</a></li>
                <li><a className="underline" href="https://www.17cyber.gouv.fr/" target="_blank" rel="noopener noreferrer">17Cyber — assistance cyber</a></li>
                <li><a className="underline" href="tel:3018">3018 — violences numériques</a></li>
                <li><a className="underline" href="https://www.cert.ssi.gouv.fr/actualites/" target="_blank" rel="noopener noreferrer">Alertes CERT-FR</a></li>
              </ul>
            </article>
          </aside>
        </section>

        {/* Fonctionnalités principales */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-800 mb-8 text-center">Que puis-je faire avec Sentinelle Numérique ?</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <button
              onClick={() => setExpandedSection(expandedSection === 'audit' ? null : 'audit')}
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all text-left border-2 border-transparent hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              <span className="text-4xl mb-4 block">🛡️</span>
              <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-teal-700">Audit sécurité</h3>
              <p className="text-gray-600 text-sm">
                Évaluez et renforcez votre cybersécurité personnelle
              </p>
            </button>
            <button
              onClick={() => setExpandedSection(expandedSection === 'transmission' ? null : 'transmission')}
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all text-left border-2 border-transparent hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              <span className="text-4xl mb-4 block">📋</span>
              <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-teal-700">Plan de transmission</h3>
              <p className="text-gray-600 text-sm">
                Organisez la transmission de votre patrimoine numérique
              </p>
            </button>
            <button
              onClick={() => setExpandedSection(expandedSection === 'post-event' ? null : 'post-event')}
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all text-left border-2 border-transparent hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              <span className="text-4xl mb-4 block">⚡</span>
              <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-teal-700">Actions post-événement</h3>
              <p className="text-gray-600 text-sm">
                Procédures et accompagnement pour vos proches
              </p>
            </button>
          </div>
        </section>

        {/* Procédures détaillées (accordéon) */}
        <section className="space-y-6 mb-16">
          {expandedSection === 'audit' && (
            <article className="bg-white rounded-2xl shadow-xl p-8 border-l-4 border-teal-500 transition-all duration-300">
              <h3 className="text-2xl font-bold text-teal-800 mb-6 flex items-center gap-2">
                🛡️ Audit de sécurité personnelle
              </h3>
              <p className="text-gray-600 mb-6">
                Évaluez les points forts et les faiblesses de votre posture numérique pour mieux protéger vos comptes, données et appareils.
              </p>
              <h4 className="font-semibold text-gray-800 mb-3">Procédures à suivre</h4>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li><strong>Inventaire des comptes</strong> — Listez vos comptes en ligne (réseaux sociaux, banques, e-commerce, messageries).</li>
                <li><strong>Analyse des mots de passe</strong> — Remplacez les mots de passe réutilisés par des secrets uniques générés par un gestionnaire.</li>
                <li><strong>Passkeys et authentification forte</strong> — Utilisez les passkeys ou la 2FA avec une clé matérielle / application. Évitez le SMS si une autre option existe.</li>
                <li><strong>Audit des appareils</strong> — Mises à jour automatiques, chiffrement, blocage, localisation et sauvegardes vérifiées.</li>
                <li><strong>Protection des données sensibles</strong> — Documents d&apos;identité, contrats, informations familiales : où sont-ils stockés et sont-ils sécurisés ?</li>
                <li><strong>Risque des communications</strong> — Méfiez-vous des appels vocaux synthétiques, SMS QR et demandes urgentes de code, même si l&apos;identité semble connue.</li>
              </ol>
              <button
                onClick={() => setExpandedSection(null)}
                className="mt-6 text-teal-600 hover:text-teal-800 font-medium text-sm"
              >
                ↑ Réduire
              </button>
            </article>
          )}

          {expandedSection === 'transmission' && (
            <article className="bg-white rounded-2xl shadow-xl p-8 border-l-4 border-cyan-500 transition-all duration-300">
              <h3 className="text-2xl font-bold text-cyan-800 mb-6 flex items-center gap-2">
                📋 Plan de transmission numérique
              </h3>
              <p className="text-gray-600 mb-6">
                Documentez ce que vous possédez en ligne pour que vos proches puissent accéder, récupérer ou fermer vos comptes et données.
              </p>
              <h4 className="font-semibold text-gray-800 mb-3">Procédures à suivre</h4>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li><strong>Répertoire des accès</strong> — Créez une liste (stockée en lieu sûr) des services avec vos identifiants ou instructions d&apos;accès.</li>
                <li><strong>Données importantes</strong> — Photos, documents administratifs, correspondances : où les retrouver et comment les récupérer.</li>
                <li><strong>Souhaits spécifiques</strong> — Que faire de votre compte Facebook, messageries, blogs, etc. (suppression, archivage, message posthume).</li>
                <li><strong>Mandataire désigné</strong> — Indiquez une personne de confiance pour exécuter ces instructions.</li>
                <li><strong>Sauvegarde indépendante</strong> — Conservez trois copies sur deux types de supports, dont une copie hors du domicile.</li>
                <li><strong>Révision régulière</strong> — Mettez à jour ce plan au moins une fois par an ou lors de changements importants.</li>
              </ol>
              <button
                onClick={() => setExpandedSection(null)}
                className="mt-6 text-cyan-600 hover:text-cyan-800 font-medium text-sm"
              >
                ↑ Réduire
              </button>
            </article>
          )}

          {expandedSection === 'post-event' && (
            <article className="bg-white rounded-2xl shadow-xl p-8 border-l-4 border-amber-500 transition-all duration-300">
              <h3 className="text-2xl font-bold text-amber-800 mb-6 flex items-center gap-2">
                ⚡ Actions post-événement
              </h3>
              <p className="text-gray-600 mb-6">
                Guidez vos proches dans les démarches à effectuer après un décès ou une incapacité : fermeture de comptes, récupération de données, communication.
              </p>
              <h4 className="font-semibold text-gray-800 mb-3">Procédures à suivre</h4>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li><strong>Consultation du plan</strong> — Ouvrir le document de transmission (coffre-fort, notaire, enveloppe scellée) selon les instructions laissées.</li>
                <li><strong>Identité numérique</strong> — Informer ou désactiver les réseaux sociaux (Facebook Mémorialisation, LinkedIn, etc.).</li>
                <li><strong>Fermeture des comptes</strong> — Suivre les procédures de chaque service (banque en ligne, e-commerce, abonnements).</li>
                <li><strong>Récupération des données</strong> — Sauvegarder photos, courriels, documents avant suppression des comptes.</li>
                <li><strong>Accompagnement</strong> — Sentinelle Numérique vous accompagne pas à pas dans ces démarches sensibles.</li>
              </ol>
              <button
                onClick={() => setExpandedSection(null)}
                className="mt-6 text-amber-600 hover:text-amber-800 font-medium text-sm"
              >
                ↑ Réduire
              </button>
            </article>
          )}
        </section>

        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Menaces à surveiller maintenant</h2>
          <div className="grid md:grid-cols-2 gap-5">
            {[
              {
                icon: '🎭',
                title: 'Appels ou messages deepfake',
                text: 'Un proche peut avoir une voix synthétique. Vérifiez avec un mot convenu ou rappelant ce proche sur un autre canal.',
              },
              {
                icon: '📲',
                title: 'Changement de carte SIM',
                text: 'Alerte SMS ou absence de réseau inexpliquée ? Contactez immédiatement l’opérateur et vos principales banques.',
              },
              {
                icon: '🔗',
                title: 'Liens et QR frauduleux',
                text: 'Ne saisissez pas vos identifiants après un QR ou un lien inattendu. Tapez vous-même l’adresse officielle.',
              },
              {
                icon: '💾',
                title: 'Fuites et ransomware',
                text: 'Coupez le réseau de l’appareil concerné, débranchez les disques non nécessaires et consultez CERT-FR ou Cybermalveillance.',
              },
            ].map((item) => (
              <article key={item.title} className="bg-white rounded-2xl p-6 shadow-md border border-cyan-100">
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Accompagnement personnalisé */}
        <section className="bg-white rounded-2xl shadow-xl p-8 mb-16 border border-teal-100">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span>🤝</span> Accompagnement personnalisé
          </h3>
          <p className="text-gray-700 mb-4">
            Chaque situation est unique. Sentinelle Numérique propose un accompagnement adapté à votre contexte : nombre de comptes, données sensibles, situation familiale.
          </p>
          <ul className="space-y-2 text-gray-600">
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-0.5">•</span>
              Bilan initial pour évaluer votre patrimoine numérique
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-0.5">•</span>
              Rédaction assistée de votre plan de transmission
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-0.5">•</span>
              Conseils pour vos proches en cas d&apos;événement
            </li>
          </ul>
        </section>

        {/* Liens utiles */}
        <section className="mb-16">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <span>🔗</span> Liens utiles
          </h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-md border border-teal-100">
              <h4 className="font-semibold text-teal-800 mb-3">Réseaux sociaux — comptes décédés</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="https://www.facebook.com/help/contact/651319028315841" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Facebook — Mémorialisation ou suppression du compte
                  </a>
                </li>
                <li>
                  <a href="https://help.instagram.com/264154560391256" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Instagram — Signaler un compte de personne décédée
                  </a>
                </li>
                <li>
                  <a href="https://www.linkedin.com/help/linkedin/answer/a1336663" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    LinkedIn — Compte de commémoration ou fermeture
                  </a>
                </li>
                <li>
                  <a href="https://support.google.com/accounts/troubleshooter/6357590" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Google — Récupération des données d&apos;un compte décédé
                  </a>
                </li>
                <li>
                  <a href="https://support.google.com/accounts/answer/3036546" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Google — Gestionnaire de compte inactif (prévention)
                  </a>
                </li>
                <li>
                  <a href="https://support.apple.com/fr-fr/102431" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Apple — Accès au compte d&apos;un proche décédé
                  </a>
                </li>
              </ul>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-md border border-teal-100">
              <h4 className="font-semibold text-teal-800 mb-3">Sécurité et bonnes pratiques</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="https://bitwarden.com/fr-fr/" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Bitwarden — Gestionnaire de mots de passe (gratuit, open source)
                  </a>
                </li>
                <li>
                  <a href="https://www.cnil.fr/fr/definition/authentification-deux-facteurs-2fa" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    CNIL — Authentification à deux facteurs (2FA)
                  </a>
                </li>
                <li>
                  <a href="https://www.cybermalveillance.gouv.fr/" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Cybermalveillance.gouv.fr — Signalement et prévention
                  </a>
                </li>
                <li>
                  <a href="https://www.service-public.fr/particuliers/vosdroits/F33566" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 hover:underline">
                    Service-public — Héritage numérique
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ rapide */}
        <section className="mb-16">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Questions fréquentes</h3>
          <div className="space-y-4">
            <details className="bg-white rounded-xl p-4 shadow-md group">
              <summary className="font-medium text-gray-800 cursor-pointer list-none flex items-center justify-between">
                Par où commencer ?
                <span className="text-teal-500 group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-3 text-gray-600 text-sm">
                Commencez par l&apos;<strong>audit de sécurité</strong> : il vous donne une vue d&apos;ensemble de votre situation. Ensuite, rédigez votre <strong>plan de transmission</strong>. Les actions post-événement concernent surtout vos proches.
              </p>
            </details>
            <details className="bg-white rounded-xl p-4 shadow-md group">
              <summary className="font-medium text-gray-800 cursor-pointer list-none flex items-center justify-between">
                Où stocker mon plan de transmission ?
                <span className="text-teal-500 group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-3 text-gray-600 text-sm">
                Dans un lieu sûr connu de votre mandataire : coffre-fort, notaire, enveloppe scellée. Ne le stockez pas uniquement en ligne ou sur un seul appareil. Une copie papier peut être utile.
              </p>
            </details>
            <details className="bg-white rounded-xl p-4 shadow-md group">
              <summary className="font-medium text-gray-800 cursor-pointer list-none flex items-center justify-between">
                Combien coûte un accès ?
                <span className="text-teal-500 group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-3 text-gray-600 text-sm">
                Chaque accès à Sentinelle Numérique consomme <strong>10 crédits</strong>. Consultez votre solde de crédits sur votre espace utilisateur.
              </p>
            </details>
          </div>
        </section>

        {/* Navigation */}
        <footer className="flex flex-wrap gap-4 justify-center pt-8 border-t border-gray-200">
          <Link
            href="/card/sentinelle-numerique"
            className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-medium hover:from-teal-700 hover:to-cyan-700 shadow-lg transition-all"
          >
            Retour à la page Sentinelle Numérique
          </Link>
          <Link
            href="/applis"
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
          >
            Voir toutes les applications
          </Link>
        </footer>
      </div>
    </div>
  );
}
