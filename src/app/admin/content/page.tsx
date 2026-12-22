'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '../../../utils/supabaseService';
import QuickActions from '../../../components/admin/QuickActions';

interface ContentItem {
  id: string;
  title: string;
  type: 'blog' | 'formation' | 'application' | 'essentiel' | 'page';
  status: 'published' | 'draft' | 'archived';
  published_at?: string;
  created_at: string;
  updated_at?: string;
  last_used_at?: string;
  author?: string;
  category?: string;
  views?: number;
  url?: string;
  usage_count?: number;
  users?: number;
}

interface LandingResult {
  slug: string;
  name: string;
  url: string;
  isValid: boolean;
  statusCode: number;
  responseTime: number;
  isCloudflareError: boolean;
  errorKind?: 'reseau' | 'synthese';
  errorMessage?: string;
}

interface LandingStatus {
  okCount: number;
  failCount: number;
  results: LandingResult[];
}

export default function AdminContent() {
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [landingStatus, setLandingStatus] = useState<LandingStatus | null>(null);
  const [landingLoading, setLandingLoading] = useState(false);
  const [landingError, setLandingError] = useState<string | null>(null);

  useEffect(() => {
    const loadContent = async () => {
      try {
        console.log('🔄 Chargement du contenu...');
        
        const supabase = getSupabaseClient();
        const allContent: ContentItem[] = [];

        // 1. Modules depuis la table modules
        const { data: modules, error: modulesError } = await supabase
          .from('modules')
          .select('id, title, description, category, price, created_at, updated_at')
          .order('created_at', { ascending: false });

        if (!modulesError && modules) {
          modules.forEach(module => {
            allContent.push({
              id: module.id,
              title: module.title,
              type: 'application',
              status: 'published',
              created_at: module.created_at,
              updated_at: module.updated_at,
              category: module.category,
              url: `/card/${module.id}`
            });
          });
        }

        // 2. Applications utilisateur depuis user_applications
        const { data: userApps, error: userAppsError } = await supabase
          .from('user_applications')
          .select(`
            module_id, 
            module_title,
            usage_count, 
            is_active, 
            created_at, 
            last_used_at,
            user_id
          `)
          .eq('is_active', true);

        if (!userAppsError && userApps) {
          // Grouper par module_id pour éviter les doublons
          const appGroups = userApps.reduce((acc, app) => {
            if (!acc[app.module_id]) {
              acc[app.module_id] = {
                id: app.module_id,
                title: app.module_title || app.module_id,
                usage_count: 0,
                users: 0,
                created_at: app.created_at,
                last_used_at: app.last_used_at,
                status: app.is_active ? 'published' : 'draft'
              };
            }
            acc[app.module_id].usage_count += app.usage_count || 0;
            acc[app.module_id].users++;
            if (app.last_used_at && (!acc[app.module_id].last_used_at || new Date(app.last_used_at) > new Date(acc[app.module_id].last_used_at))) {
              acc[app.module_id].last_used_at = app.last_used_at;
            }
            return acc;
          }, {} as Record<string, any>);

          // Définir les modules essentiels et premium
          const essentialModules = ['metube', 'psitransfer', 'pdf', 'librespeed', 'vote', 'reveil-intelligent'];
          const premiumModules = ['qrcodes', 'home-assistant'];
          
          Object.values(appGroups).forEach((app: any) => {
            const isEssential = essentialModules.some(essentialId => 
              app.id === essentialId || 
              app.title.toLowerCase().includes(essentialId.toLowerCase())
            );
            const isPremium = premiumModules.some(premiumId => 
              app.id === premiumId || 
              app.title.toLowerCase().includes(premiumId.toLowerCase())
            );

            let contentType: 'application' | 'blog' | 'formation' | 'page' | 'essentiel' = 'application';
            if (isEssential) contentType = 'essentiel';
            else if (isPremium) contentType = 'application'; // Les modules premium sont traités comme applications

            allContent.push({
              id: app.id,
              title: app.title,
              type: contentType,
              status: app.status,
              created_at: app.created_at,
              last_used_at: app.last_used_at,
              usage_count: app.usage_count,
              users: app.users,
              url: `/card/${app.id}`
            });
          });
        }

        // 3. Crédits utilisateur depuis user_tokens
        const { data: tokens, error: tokensError } = await supabase
          .from('user_tokens')
          .select('user_id, tokens, package_name, created_at, updated_at')
          .order('created_at', { ascending: false });

        if (!tokensError && tokens) {
          // Grouper par package pour éviter les doublons
          const tokenGroups = tokens.reduce((acc, token) => {
            const packageName = token.package_name || 'Standard Package';
            if (!acc[packageName]) {
              acc[packageName] = {
                id: `tokens-${packageName}`,
                title: `Package ${packageName}`,
                users: 0,
                total_tokens: 0,
                created_at: token.created_at,
                updated_at: token.updated_at
              };
            }
            acc[packageName].users++;
            acc[packageName].total_tokens += token.tokens || 0;
            return acc;
          }, {} as Record<string, any>);

          Object.values(tokenGroups).forEach((tokenGroup: any) => {
            allContent.push({
              id: tokenGroup.id,
              title: tokenGroup.title,
              type: 'application',
              status: 'published',
              created_at: tokenGroup.created_at,
              updated_at: tokenGroup.updated_at,
              users: tokenGroup.users,
              usage_count: tokenGroup.total_tokens,
              url: '/crédits'
            });
          });
        }

        // 4. Pages statiques (hardcodées)
        const staticPages: ContentItem[] = [
          {
            id: 'applications',
            title: 'Applications IA',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/applis'
          },
          {
            id: 'essentiels',
            title: 'Applications Essentielles',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/essentiels'
          },
          {
            id: 'modules',
            title: 'Mes Applications',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/modules'
          },
          {
            id: 'encours',
            title: 'Mon compte — applis visitées',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/account'
          },
          {
            id: 'community',
            title: 'Communauté',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/community'
          },
          {
            id: 'contact',
            title: 'Contact',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/contact'
          },
          {
            id: 'pricing2',
            title: 'Tarifs',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/pricing2'
          },
          {
            id: 'about',
            title: 'À propos',
            type: 'page',
            status: 'published',
            created_at: new Date().toISOString(),
            url: '/about'
          }
        ];

        allContent.push(...staticPages);

        // Trier par date de création (plus récent en premier)
        allContent.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        console.log(`✅ ${allContent.length} éléments de contenu chargés`);
        setContentItems(allContent);
      } catch (error) {
        console.error('❌ Erreur lors du chargement du contenu:', error);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, []);

  const refreshLandingStatus = async () => {
    setLandingLoading(true);
    setLandingError(null);
    try {
      const response = await fetch('/api/admin/check-landing-pages', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status}`);
      }
      const data = await response.json();
      setLandingStatus(data);
    } catch (error) {
      setLandingError(error instanceof Error ? error.message : 'Erreur réseau');
    } finally {
      setLandingLoading(false);
    }
  };

  useEffect(() => {
    void refreshLandingStatus();
  }, []);

  const getTypeLabel = (type: string) => {
    const labels = {
      'application': 'Application',
      'essentiel': 'Essentiel',
      'page': 'Page'
    };
    return labels[type as keyof typeof labels] || 'Autre';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      published: { color: 'bg-green-100 text-green-800', text: 'Publié', icon: '✅' },
      draft: { color: 'bg-yellow-100 text-yellow-800', text: 'Brouillon', icon: '📝' },
      archived: { color: 'bg-gray-100 text-gray-800', text: 'Archivé', icon: '📦' },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <span className="mr-1">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const filteredContent = contentItems.filter(item => {
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    const matchesStatus = filter === 'all' || item.status === filter;
    return matchesType && matchesStatus;
  });

  const contentTypes = [
    { value: 'all', label: 'Tous', count: contentItems.length },
    { value: 'application', label: 'Applications', count: contentItems.filter(item => item.type === 'application').length },
    { value: 'essentiel', label: 'Essentiels', count: contentItems.filter(item => item.type === 'essentiel').length },
    { value: 'page', label: 'Pages', count: contentItems.filter(item => item.type === 'page').length },
    { value: 'landing', label: 'Landing pages', count: landingStatus?.results.length ?? 34 },
  ];

  const statusFilters = [
    { value: 'all', label: 'Tous', count: contentItems.length },
    { value: 'published', label: 'Publiés', count: contentItems.filter(item => item.status === 'published').length },
    { value: 'draft', label: 'Brouillons', count: contentItems.filter(item => item.status === 'draft').length },
    { value: 'archived', label: 'Archivés', count: contentItems.filter(item => item.status === 'archived').length },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Gestion du contenu
        </h1>
        <p className="text-gray-600">
          Gérez tous les contenus du site : articles de blog, formations, modules et pages
        </p>
        <p className="mt-3 text-xs text-gray-400">
          Interface Admin Landing — version 2026-12-20.15
        </p>
      </div>

      {/* Statistiques par type */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {contentTypes.map((type) => (
          <div 
            key={type.value}
            className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 cursor-pointer transition-colors ${
              typeFilter === type.value ? 'ring-2 ring-red-500' : 'hover:bg-gray-50'
            }`}
            onClick={() => setTypeFilter(type.value)}
          >
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">{type.label}</p>
              <p className="text-2xl font-bold text-gray-900">{type.count}</p>
            </div>
          </div>
        ))}
      </div>

      {typeFilter === 'landing' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">État des landing pages</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Vérification directe des fiches IAHome et des domaines publics configurés
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshLandingStatus()}
                disabled={landingLoading}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {landingLoading ? 'Vérification...' : 'Actualiser'}
              </button>
            </div>

            {landingError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {landingError}
              </div>
            )}

            {landingLoading && !landingStatus ? (
              <div className="mt-6 text-center text-gray-500">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mb-3"></div>
                <p>Vérification des landing pages...</p>
              </div>
            ) : landingStatus ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="rounded-xl border border-gray-200 p-4 text-center">
                  <p className="text-sm text-gray-500">Pages vérifiées</p>
                  <p className="text-3xl font-bold text-gray-900">{landingStatus.results.length}</p>
                </div>
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                  <p className="text-sm text-green-700">Disponibles</p>
                  <p className="text-3xl font-bold text-green-800">{landingStatus.okCount}</p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                  <p className="text-sm text-red-700">À vérifier</p>
                  <p className="text-3xl font-bold text-red-800">{landingStatus.failCount}</p>
                </div>
              </div>
            ) : null}
          </div>

          {landingStatus && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="divide-y divide-gray-200">
                {landingStatus.results.map((landing) => (
                  <div key={landing.slug} className="p-5 hover:bg-gray-50">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{landing.name}</h3>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                            landing.isValid
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {landing.isValid ? '✅ Disponible' : '❌ Indisponible'}
                          </span>
                          {landing.isCloudflareError && (
                            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-orange-100 text-orange-800">
                              Cloudflare
                            </span>
                          )}
                          {landing.errorKind === 'reseau' && (
                            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-red-100 text-red-800">
                              Erreur réseau
                            </span>
                          )}
                          {landing.errorKind === 'synthese' && (
                            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-amber-100 text-amber-800">
                              Erreur synthèse
                            </span>
                          )}
                        </div>
                        <a
                          href={landing.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline break-all"
                        >
                          {landing.url}
                        </a>
                        {landing.errorMessage && (
                          <p className="mt-2 text-sm text-red-600">{landing.errorMessage}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 shrink-0">
                        <span>HTTP {landing.statusCode || '-'}</span>
                        <span>{landing.responseTime} ms</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
      {/* Filtres par statut */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtrer par statut</h3>
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((status) => (
            <button
              key={status.value}
              onClick={() => setFilter(status.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === status.value
                  ? 'bg-red-100 text-red-700 border-2 border-red-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status.label} ({status.count})
            </button>
          ))}
        </div>
      </div>

      {/* Liste du contenu */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {typeFilter === 'all' ? 'Tout le contenu' : `${getTypeLabel(typeFilter)} - ${filteredContent.length} éléments`}
          </h2>
        </div>
        
        <div className="divide-y divide-gray-200">
          {filteredContent.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-gray-400 text-4xl mb-4">📝</div>
              <p className="text-gray-500">Aucun contenu trouvé</p>
            </div>
          ) : (
            filteredContent.map((item) => (
              <div key={item.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900 truncate">
                        {item.title}
                      </h3>
                      {getStatusBadge(item.status)}
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getTypeLabel(item.type)}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-6 text-sm text-gray-500 mb-2">
                      <div className="flex items-center">
                        <span className="mr-1">📅</span>
                        Créé le {new Date(item.created_at).toLocaleDateString('fr-FR')}
                      </div>
                      {item.updated_at && (
                        <div className="flex items-center">
                          <span className="mr-1">✏️</span>
                          Modifié le {new Date(item.updated_at).toLocaleDateString('fr-FR')}
                        </div>
                      )}
                      {item.published_at && (
                        <div className="flex items-center">
                          <span className="mr-1">🚀</span>
                          Publié le {new Date(item.published_at).toLocaleDateString('fr-FR')}
                        </div>
                      )}
                      {item.last_used_at && (
                        <div className="flex items-center">
                          <span className="mr-1">⚡</span>
                          Utilisé le {new Date(item.last_used_at).toLocaleDateString('fr-FR')}
                        </div>
                      )}
                      {item.author && (
                        <div className="flex items-center">
                          <span className="mr-1">👤</span>
                          {item.author}
                        </div>
                      )}
                      {item.category && (
                        <div className="flex items-center">
                          <span className="mr-1">🏷️</span>
                          {item.category}
                        </div>
                      )}
                      {item.users && (
                        <div className="flex items-center">
                          <span className="mr-1">👥</span>
                          {item.users} utilisateurs
                        </div>
                      )}
                      {item.usage_count !== undefined && (
                        <div className="flex items-center">
                          <span className="mr-1">📊</span>
                          {item.usage_count} utilisations
                        </div>
                      )}
                    </div>

                    {item.url && (
                      <div className="text-sm text-blue-600">
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          🔗 Voir le contenu
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <button className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors">
                      Modifier
                    </button>
                    {item.type !== 'page' && (
                      <button className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200 transition-colors">
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

        </>
      )}

      {/* Actions rapides */}
      <QuickActions />
    </div>
  );
}

