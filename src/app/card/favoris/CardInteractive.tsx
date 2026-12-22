'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Breadcrumb from '../../../components/Breadcrumb';
import CardPageActivationSection from '../../../components/CardPageActivationSection';
import { useCustomAuth } from '../../../hooks/useCustomAuth';
import { openModuleAppWithToken, openPendingModuleTab } from '@/utils/moduleAppUrl';
import { FAVORIS_KARAKEEP_ENTRY_URL } from '@/utils/productLandingHosts';
import type { CardInteractiveProps, CardModuleData } from '@/types/cardModule';

export default function FavorisCardPage({ initialModule }: CardInteractiveProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, loading: authLoading } = useCustomAuth();
  const [card, setCard] = useState<CardModuleData | null>(initialModule ?? null);
  const [openAppHandled, setOpenAppHandled] = useState(false);
  const [accessLoading, setAccessLoading] = useState(false);

  const accessFavorisWithJWT = useCallback(async () => {
    if (!user?.id) {
      router.push(`/login?redirect=${encodeURIComponent('/card/favoris')}`);
      return;
    }

    const pendingTab = openPendingModuleTab();
    setAccessLoading(true);
    try {
      const tokenResponse = await fetch('/api/generate-access-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          userEmail: user.email,
          moduleId: 'favoris',
        }),
      });

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json().catch(() => ({}));
        throw new Error(
          (errorData.error as string) || 'Erreur génération token'
        );
      }

      const tokenData = await tokenResponse.json();
      if (!tokenData?.token) {
        throw new Error("Token d'accès manquant");
      }

      openModuleAppWithToken(
        'favoris',
        tokenData.token,
        FAVORIS_KARAKEEP_ENTRY_URL,
        pendingTab
      );
    } catch (error) {
      if (pendingTab && !pendingTab.closed) {
        pendingTab.close();
      }
      alert(
        `Erreur lors de l'accès: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
      );
    } finally {
      setAccessLoading(false);
    }
  }, [router, user?.email, user?.id]);

  const tokenError = searchParams.get('tokenError') === '1';

  useEffect(() => {
    if (openAppHandled || authLoading || !isAuthenticated || !user) return;
    const shouldOpen =
      searchParams.get('openApp') === '1' ||
      searchParams.get('openBookmarks') === '1';
    if (!shouldOpen) return;

    setOpenAppHandled(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/generate-access-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            moduleId: 'favoris',
            userId: user.id,
            userEmail: user.email,
          }),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (data?.token) {
          openModuleAppWithToken(
            'favoris',
            data.token,
            FAVORIS_KARAKEEP_ENTRY_URL
          );
          window.history.replaceState({}, document.title, '/card/favoris');
        }
      } catch (error) {
        console.error('Erreur lors du retour sur Favoris apres connexion:', error);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [authLoading, isAuthenticated, openAppHandled, searchParams, user]);

  if (!card) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white/60 backdrop-blur-sm border-b border-slate-200/50 pt-2">
        <div className="max-w-7xl mx-auto px-6 py-1">
          <Breadcrumb items={[
            { label: 'Accueil', href: '/' },
            { label: 'Essentiels', href: '/essentiels' },
            { label: card.title },
          ]} />
        </div>
      </div>

      <section className="relative overflow-hidden bg-gradient-to-br from-violet-100 via-amber-50 to-yellow-100 py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex-1 max-w-2xl">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-violet-800 via-amber-700 to-yellow-700 bg-clip-text text-transparent leading-tight mb-4">
                Tous vos liens utiles dans un dashboard personnel
              </h1>
              <span className="inline-block px-4 py-2 bg-white/70 text-violet-900 text-sm font-bold rounded-full mb-4">
                {card.category || 'OUTILS QUOTIDIEN'}
              </span>
              <p className="text-xl text-slate-700 mb-6">{card.description}</p>
              <div className="flex flex-wrap gap-3">
                {['📁 Categories', '🤖 Assistant IA', '🔍 Recherche rapide', '🔐 Compte prive'].map((tag) => (
                  <span key={tag} className="bg-white/75 text-slate-800 px-4 py-2 rounded-full text-sm font-medium">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex-1 flex justify-center">
              <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-8 shadow-2xl border-2 border-violet-200">
                <span className="text-7xl" aria-hidden>⭐</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8 max-w-xl bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          <div className="space-y-4">
            {tokenError && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                Le jeton d&apos;accès est invalide ou expiré. Cliquez sur{' '}
                <strong>Accéder à Favoris</strong> pour en générer un nouveau (10
                crédits).
              </p>
            )}
            <p className="text-sm text-slate-600">
              Accès sécurisé IAHome : un jeton unique ouvre{' '}
              <span className="font-mono text-xs text-violet-800">
                {FAVORIS_KARAKEEP_ENTRY_URL}?token=…
              </span>
              , puis synchronise votre compte Karakeep (Docker).
            </p>
            <button
              type="button"
              disabled={accessLoading}
              onClick={() => {
                if (!isAuthenticated || !user) {
                  router.push(
                    `/login?redirect=${encodeURIComponent('/card/favoris?openBookmarks=1')}`
                  );
                  return;
                }
                void accessFavorisWithJWT();
              }}
              className="w-full font-semibold py-5 px-6 rounded-2xl transition-all duration-300 flex flex-col items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-amber-500 hover:from-violet-700 hover:to-amber-600 text-white shadow-lg hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span className="text-2xl" aria-hidden>
                ⭐
              </span>
              <span className="font-bold text-lg text-center">
                {isAuthenticated && user
                  ? 'Accéder à Favoris'
                  : 'Connectez-vous pour accéder'}
              </span>
              <span className="text-sm font-normal text-white/95 text-center">
                10 tokens par accès
              </span>
            </button>

            {isAuthenticated && user && (
              <button
                type="button"
                disabled={accessLoading}
                onClick={() => void accessFavorisWithJWT()}
                className="w-full rounded-xl border-2 border-violet-600 bg-white px-6 py-4 text-center font-semibold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {accessLoading ? 'Ouverture de vos favoris…' : 'Mes favoris'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <article className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-5">Pourquoi utiliser Favoris ?</h2>
            <ul className="space-y-4 text-slate-700">
              <li><strong>Centralisez</strong> vos outils, articles, videos et ressources utiles.</li>
              <li><strong>Classez</strong> vos liens dans des categories adaptees a vos usages.</li>
              <li><strong>Retrouvez</strong> rapidement une ressource grace a la recherche.</li>
              <li><strong>Discutez</strong> avec l&apos;assistant IA pour ajouter ou organiser vos favoris.</li>
              <li><strong>Synchronisez</strong> votre dashboard avec votre compte IAHome.</li>
            </ul>
          </article>

          <article className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-5">Exemples d&apos;utilisation</h2>
            <div className="grid gap-3">
              {[
                ['Teletravail', 'Mail, Drive, visio, gestion de projet'],
                ['Veille IA', 'Articles, outils, formations et actualites'],
                ['Start page', 'Vos liens quotidiens sur une page personnelle'],
              ].map(([title, detail]) => (
                <div key={title} className="rounded-xl border border-violet-100 bg-violet-50/70 p-4">
                  <p className="font-semibold text-violet-950">{title}</p>
                  <p className="mt-1 text-sm text-slate-600">{detail}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>

      <CardPageActivationSection
        moduleId="favoris"
        moduleName="Favoris IAHome"
        tokenCost={10}
        tokenUnit="par acces"
        gradientColors="from-violet-600 to-amber-500 hover:from-violet-700 hover:to-amber-600"
        icon="⭐"
        loginReturnPath="/card/favoris?openBookmarks=1"
        accessUrl={FAVORIS_KARAKEEP_ENTRY_URL}
      />
    </div>
  );
}