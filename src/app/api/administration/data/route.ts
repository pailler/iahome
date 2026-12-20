import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseServiceRoleKey } from '@/utils/supabaseConfig';

const supabase = createClient(
  getSupabaseUrl(),
  getSupabaseServiceRoleKey()
);

const FALLBACK_ADMINISTRATIONS = [
  {
    name: 'CAF (Caisse d’Allocations Familiales)',
    icon: '👨‍👩‍👧‍👦',
    color: 'blue',
    services: [
      { name: 'Caf.fr — Mon compte', description: 'Allocations familiales, aide au logement, RSA et prestations.', url: 'https://www.caf.fr/', icon: '👨‍👩‍👧‍👦', popular: true },
      { name: 'Mes démarches CAF', description: 'Déposer une demande ou suivre un dossier.', url: 'https://connect.caf.fr/', icon: '📋', popular: true },
    ],
  },
  {
    name: 'Sécurité Sociale',
    icon: '🏥',
    color: 'green',
    services: [
      { name: 'Ameli', description: 'Remboursements, carte Vitale et professionnels de santé.', url: 'https://www.ameli.fr/', icon: '🏥', popular: true },
      { name: 'Mon espace santé', description: 'Accès au dossier médical partagé.', url: 'https://www.monespacesante.fr/', icon: '🩺', popular: false },
    ],
  },
  {
    name: 'Impôts',
    icon: '📊',
    color: 'purple',
    services: [
      { name: 'Impots.gouv.fr', description: 'Déclaration, paiement et situation fiscale.', url: 'https://www.impots.gouv.fr/', icon: '📊', popular: true },
      { name: 'Simulateurs des impôts', description: 'Estimations et simulateurs officiels.', url: 'https://simulateur-ir-ifi.impots.gouv.fr/', icon: '🧮', popular: false },
    ],
  },
  {
    name: 'Permis de conduire',
    icon: '🚗',
    color: 'red',
    services: [
      { name: 'Demande de permis', description: 'Suivi de dossier et démarches permis.', url: 'https://permisdeconduire.ants.gouv.fr/', icon: '🚗', popular: true },
    ],
  },
  {
    name: 'Papiers d’identité',
    icon: '🪪',
    color: 'indigo',
    services: [
      { name: 'ANTS — Carte d’identité', description: 'Pré-demande, rendez-vous et suivi.', url: 'https://passeport.ants.gouv.fr/demarches-en-ligne', icon: '🪪', popular: true },
    ],
  },
  {
    name: 'Retraites',
    icon: '👴',
    color: 'amber',
    services: [
      { name: 'Info-retraite', description: 'Situation retraite, estimation et démarches.', url: 'https://www.info-retraite.fr/', icon: '👴', popular: true },
    ],
  },
  {
    name: 'Emploi et Chômage',
    icon: '💼',
    color: 'sky',
    services: [
      { name: 'France Travail', description: 'Inscription, offres et accompagnement.', url: 'https://www.francetravail.fr/', icon: '💼', popular: true },
    ],
  },
  {
    name: 'Scolarité et Éducation',
    icon: '🎓',
    color: 'teal',
    services: [
      { name: 'Service-Public — scolarité', description: 'Inscriptions, bourses et démarches scolaires.', url: 'https://www.service-public.fr/particuliers/vosdroits/N19805', icon: '🎓', popular: true },
    ],
  },
  {
    name: 'Handicap',
    icon: '♿',
    color: 'orange',
    services: [
      { name: 'Mes droits handicap', description: 'Aides, allocations et orientation.', url: 'https://www.handicap.gouv.fr/', icon: '♿', popular: true },
    ],
  },
];

// GET - Récupérer toutes les catégories et services pour l'affichage public
export async function GET(request: NextRequest) {
  try {
    // Récupérer les catégories actives
    const { data: categories, error: categoriesError } = await supabase
      .from('administration_categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (categoriesError) {
      console.error('Erreur lors de la récupération des catégories:', categoriesError);
      return NextResponse.json({
        success: true,
        data: FALLBACK_ADMINISTRATIONS,
        fallback: true,
      }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    }

    // Récupérer les services actifs avec leurs catégories
    const { data: services, error: servicesError } = await supabase
      .from('administration_services')
      .select(`
        *,
        category:administration_categories(id, name, icon, color)
      `)
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (servicesError) {
      console.error('Erreur lors de la récupération des services:', servicesError);
      // Si erreur sur les services, on continue avec un tableau vide
    }

    // Grouper les services par catégorie
    // S'assurer que categories et services sont des tableaux
    const safeCategories = Array.isArray(categories) ? categories : [];
    const safeServices = Array.isArray(services) ? services : [];
    const administrations = safeCategories.map((category) => {
      const categoryServices = safeServices
        .filter((service: any) => service.category_id === category.id)
        .map((service: any) => ({
          name: service.name,
          description: service.description || '',
          url: service.url,
          icon: service.icon || '🔗',
          popular: service.is_popular || false,
          appStoreUrl: service.app_store_url || undefined,
          playStoreUrl: service.play_store_url || undefined
        }));

      return {
        name: category.name,
        icon: category.icon,
        color: category.color,
        services: categoryServices
      };
    }).filter((admin) => admin.services.length > 0); // Ne garder que les catégories avec des services

    if (administrations.length === 0) {
      return NextResponse.json({
        success: true,
        data: FALLBACK_ADMINISTRATIONS,
        fallback: true,
      }, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: administrations
    }, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des données:', error);
    return NextResponse.json({
      success: false,
      error: error?.message || 'Erreur inconnue',
      data: FALLBACK_ADMINISTRATIONS,
      fallback: true,
    }, { 
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
  }
}

