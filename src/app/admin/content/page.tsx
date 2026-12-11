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

interface LandingCheckResult {
  slug: string;
  name: string;
  url: string;
  isValid?: boolean;
  statusCode?: number;
  errorMessage?: string;
  responseTime?: number;
  isCloudflareError?: boolean;
}

export default function AdminContent() {
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'content' | 'landing'>('content');
  const [landingResults, setLandingResults] = useState<LandingCheckResult[]>([]);
  const [landingLoading, setLandingLoading] = useState(false);
  const [landingChecked, setLandingChecked] = useState(false);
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

  const getTypeLabel = (type: string) => {
    const labels = {
      'application': 'Application',
      'essentiel': 'Essentiel',
      'page': 'Page'
    };
    return labels[type as keyof typeof labels] || 'Autre';
  };

  const checkLandingPages = async () => {
    setLandingLoading(true);
    setLandingError(null);
    setLandingChecked(false);
    try {
      const res = await fetch('/api/admin/check-landing-pages');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de la vérification des landing pages');
      }
      setLandingResults(data.results || []);
      setLandingChecked(true);
    } catch (error: unknown) {
      const err = error as { message?: string };
      setLandingError(err.message || 'Erreur inconnue');
    } finally {
      setLandingLoading(false);
    }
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

        {/* Onglets */}
        <div className="mt-4 flex gap-2 border-t border-gray-100 pt-4">
          <button
            onClick={() => setActiveTab('content')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'content'
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            📄 Contenu
          </button>
          <button
            onClick={() => setActiveTab('landing')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'landing'
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            🌐 Landing pages
          </button>
        </div>
      </div>

      {activeTab === 'landing' ? (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Vérification des landing pages</h2>
                <p className="text-gray-600 text-sm">
                  Vérifie que chaque landing page (sous-domaine) répond en HTTP 200.
                </p>
              </div>
              <button
                onClick={checkLandingPages}
                disabled={landingLoading}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {landingLoading ? 'Vérification…' : '🔄 Vérifier'}
              </button>
            </div>

            {landingError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                ❌ {landingError}
              </div>
            )}

            {landingLoading && (
              <div className="mt-4 flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
              </div>
            )}

            {landingChecked && !landingLoading && (
              <>
                <div className="mt-4 flex items-center gap-4 text-sm">
                  <span className="px-3 py-1 rounded-full bg-green-100 text-green-800 font-medium">
                    ✅ {landingResults.filter((r) => r.isValid).length} OK
                  </span>
                  <span className="px-3 py-1 rounded-full bg-red-100 text-red-800 font-medium">
                    ❌ {landingResults.filter((r) => !r.isValid).length} échec(s)
                  </span>
                </div>

                <div className="mt-4 overflow-hidden rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">Landing page</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">URL</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">Statut</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">Temps</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {landingResults.map((r) => (
                        <tr key={r.slug} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium text-gray-900">{r.name}</td>
                          <td className="px-4 py-2 text-blue-600 break-all">
                            <a href={r.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                              {r.url}
                            </a>
                          </td>
                          <td className="px-4 py-2">
                            {r.isValid ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                ✅ {r.statusCode}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                ❌ {r.statusCode ?? '—'} {r.errorMessage ? `(${r.errorMessage})` : ''}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-gray-500">{r.responseTime} ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {!landingChecked && !landingLoading && (
              <div className="mt-4 p-8 text-center">
                <div className="text-gray-400 text-4xl mb-4">🌐</div>
                <p className="text-gray-500">Cliquez sur « Vérifier » pour tester les landing pages</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Statistiques par type */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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

      {/* Actions rapides */}
      <QuickActions />
        </>
      )}
    </div>
  );
}

