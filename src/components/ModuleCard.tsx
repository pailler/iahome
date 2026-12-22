'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getTokenCostForModuleId, FREE_UNLIMITED_ACCESS_LABEL } from '../utils/tokenActionService';
import { getPhotoboothModuleDisplayTitle } from '../utils/photoboothProductName';

interface ModuleCardProps {
  module: {
    id: string;
    title: string;
    description: string;
    subtitle?: string;  // Ajouter cette ligne
    category: string;
    price: number | string;
    youtube_url?: string;
    url?: string;
    image_url?: string;
  };
  userEmail?: string;
}

export default function ModuleCard({ module, userEmail }: ModuleCardProps) {
  // Fonction pour mapper les IDs de modules vers les slugs corrects pour les routes
  const getModuleSlug = (moduleId: string, moduleTitle: string): string => {
    // Mapping des IDs numériques et textuels vers les slugs corrects
    const moduleIdMapping: { [key: string]: string } = {
      // IDs numériques
      '1': 'pdf',
      '2': 'metube',
      '3': 'librespeed',
      '4': 'psitransfer',
      '5': 'qrcodes',
      '7': 'stablediffusion',
      '8': 'ruinedfooocus',
      '10': 'comfyui',
      '11': 'cogstudio',
      // IDs textuels (garder tels quels s'ils sont déjà corrects)
      'librespeed': 'librespeed',
      'metube': 'metube',
      'psitransfer': 'psitransfer',
      'qrcodes': 'qrcodes',
      'pdf': 'pdf',
      'pdf+': 'pdf',
      'stablediffusion': 'stablediffusion',
      'ruinedfooocus': 'ruinedfooocus',
      'comfyui': 'comfyui',
      'cogstudio': 'cogstudio',
      'code-learning': 'code-learning',
      'meeting-reports': 'meeting-reports',
      'hunyuan3d': 'hunyuan3d',
      'whisper': 'whisper',
      'home-assistant': 'home-assistant',
      'administration': 'administration',
      'apprendre-autrement': 'apprendre-autrement',
      'prompt-generator': 'prompt-generator',
      'cv-generator': 'cv-generator',
      'voice-isolation': 'voice-isolation',
      'tts': 'tts',
      'photomaker': 'photomaker',
      'animagine-xl': 'animagine-xl',
      'animaginexl': 'animagine-xl',
      'florence-2': 'florence-2',
      'florence2': 'florence-2',
      'birefnet': 'birefnet',
      'musetalk': 'musetalk',
      'photo-vivante': 'photo-vivante',
      'sentinelle-numerique': 'sentinelle-numerique',
      'sentinellenumerique': 'sentinelle-numerique',
      'vote': 'vote',
      'reveil-intelligent': 'reveil-intelligent',
      'resas-system': 'resas-system',
      'photobooth': 'photobooth',
    };

    // Vérifier d'abord le mapping direct
    if (moduleIdMapping[moduleId]) {
      return moduleIdMapping[moduleId];
    }

    // Si pas de mapping, essayer de trouver par titre
    const titleLower = moduleTitle.toLowerCase();
    if (titleLower.includes('librespeed') || titleLower.includes('speed')) {
      return 'librespeed';
    }
    if (titleLower.includes('metube') || titleLower.includes('me tube')) {
      return 'metube';
    }
    if (titleLower.includes('psitransfer') || titleLower.includes('psi transfer')) {
      return 'psitransfer';
    }
    if (titleLower.includes('qrcode') || titleLower.includes('qr code')) {
      return 'qrcodes';
    }
    if (titleLower.includes('pdf')) {
      return 'pdf';
    }
    if (titleLower.includes('code learning') || titleLower.includes('code-learning')) {
      return 'code-learning';
    }
    if (titleLower.includes('stable diffusion')) {
      return 'stablediffusion';
    }
    if (titleLower.includes('ruinedfooocus') || titleLower.includes('ruined fooocus')) {
      return 'ruinedfooocus';
    }
    if (titleLower.includes('comfyui') || titleLower.includes('comfy ui')) {
      return 'comfyui';
    }
    if (titleLower.includes('cogstudio') || titleLower.includes('cog studio')) {
      return 'cogstudio';
    }
    if (titleLower.includes('meeting reports') || titleLower.includes('meeting-reports')) {
      return 'meeting-reports';
    }
    if (titleLower.includes('hunyuan') || titleLower.includes('hunyuan3d')) {
      return 'hunyuan3d';
    }
    if (titleLower.includes('whisper')) {
      return 'whisper';
    }
    if (titleLower.includes('home assistant') || titleLower.includes('home-assistant') || titleLower.includes('domotique')) {
      return 'home-assistant';
    }
    if (titleLower.includes('administration') || titleLower.includes('services administratifs')) {
      return 'administration';
    }
    if (titleLower.includes('apprendre autrement') || titleLower.includes('apprendre-autrement')) {
      return 'apprendre-autrement';
    }
    if (titleLower.includes('prompt') || titleLower.includes('générateur de prompts') || titleLower.includes('prompt-generator')) {
      return 'prompt-generator';
    }
    if (titleLower.includes('générateur de cv') || titleLower.includes('cv ia') || titleLower.includes('cv-generator')) {
      return 'cv-generator';
    }
    if (titleLower.includes('sentinelle') || titleLower.includes('sentinelle numérique')) {
      return 'sentinelle-numerique';
    }
    if (titleLower.includes('réservation matériel') || titleLower.includes('reservation materiel')) {
      return 'resas-system';
    }
    if (titleLower.includes('réveil intelligent') || titleLower.includes('reveil intelligent') || titleLower.includes('reveil-intelligent')) {
      return 'reveil-intelligent';
    }
    if (titleLower.includes('synthèse vocale') || titleLower.includes('synthese vocale') || titleLower.includes('text to speech') || titleLower.includes('text-to-speech') || titleLower.includes('(tts)')) {
      return 'tts';
    }
    if (titleLower.includes('voice isolation') || titleLower.includes('voice-isolation') || titleLower.includes('isolation vocale')) {
      return 'voice-isolation';
    }
    if (titleLower.includes('animagine') || titleLower.includes('animaginexl') || titleLower.includes('animagine-xl')) {
      return 'animagine-xl';
    }
    if (titleLower.includes('florence-2') || titleLower.includes('florence 2') || titleLower.includes('florence2')) {
      return 'florence-2';
    }
    if (titleLower.includes('birefnet') || titleLower.includes('bi ref net')) {
      return 'birefnet';
    }
    if (titleLower.includes('musetalk') || titleLower.includes('muse talk')) {
      return 'musetalk';
    }
    if (titleLower.includes('photo vivante') || titleLower.includes('photo-vivante')) {
      return 'photo-vivante';
    }

    // Fallback: utiliser l'ID tel quel (peut-être déjà un slug valide)
    return moduleId;
  };

  // Si les données sont vides, afficher un message
  if (!module) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
        <div className="text-center text-gray-500">
          <p>Aucune donnée module disponible</p>
        </div>
      </div>
    );
  }
  
  // Vérifier que les propriétés essentielles existent
  if (!module.title || !module.id) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
        <div className="text-center text-gray-500">
          <p>Données module incomplètes</p>
        </div>
      </div>
    );
  }

  // Obtenir le slug correct pour le lien
  const moduleSlug = getModuleSlug(module.id, module.title);

  /** Tarif affiché : TOKEN_COSTS pour les modules référencés, sinon prix Supabase. */
  const moduleIdLowerForPrice = String(module.id ?? '').trim().toLowerCase();
  const tokenCostFromConfig = getTokenCostForModuleId(moduleIdLowerForPrice);
  const effectiveModulePrice =
    moduleIdLowerForPrice === 'photobooth' ||
    moduleIdLowerForPrice === 'resas-system' ||
    tokenCostFromConfig === 0
      ? tokenCostFromConfig
      : module.price;
  
  // Supprimé la gestion d'erreur d'image qui empêchait l'affichage
  // const [imageError, setImageError] = useState(false);
  
  const formatPrice = (price: number | string) => {
    try {
      // Convertir en nombre si c'est une chaîne
      const numericPrice = typeof price === 'string' ? parseFloat(price) : price;
      
      // Vérifier si le prix est 0, null, undefined ou NaN
      if (numericPrice === 0 || numericPrice === null || numericPrice === undefined || isNaN(numericPrice)) return 'Gratuit';
      
      // Formater le prix en crédits
      return `${numericPrice} crédits`;
    } catch (error) {
      // Fallback simple
      const numericPrice = typeof price === 'string' ? parseFloat(price) : price;
      if (numericPrice === 0 || numericPrice === null || numericPrice === undefined || isNaN(numericPrice)) return 'Gratuit';
      return `${numericPrice} crédits`;
    }
  };

  // Fonction pour obtenir l'image appropriée selon le module
  const getModuleImage = (title: string, imageUrl?: string, moduleId?: string) => {
    // Vérifier d'abord si c'est un module spécial qui n'utilise pas d'image
    const titleLower = title.toLowerCase();
    const idLower = (moduleId || '').toLowerCase();
    
    // Modules qui n'utilisent pas d'image (fond avec gradient)
    if (idLower === 'home-assistant' || idLower === 'homeassistant' || titleLower.includes('domotisez votre habitat')) {
      return null; // Pas d'image pour Home Assistant
    }
    
    // Forcer l'utilisation d'images JPG simples
    // Mapping précis vers les images JPG existantes
    
    if (titleLower.includes('stable') || titleLower.includes('diffusion') || titleLower.includes('sd')) {
      return '/images/stablediffusion.jpg';
    }
    
    if (titleLower.includes('photobooth') || titleLower.includes('photo booth') || idLower === 'photobooth') {
      return '/images/photobooth.png';
    }

    if (
      titleLower.includes('photo vivante') ||
      titleLower.includes('photo-vivante') ||
      idLower === 'photo-vivante'
    ) {
      return '/images/photo-vivante.jpg';
    }
    
    if (
      (titleLower.includes('photo') || titleLower.includes('image')) &&
      idLower !== 'favoris' &&
      !titleLower.includes('favoris')
    ) {
      return '/images/iaphoto.jpg';
    }
    
    if (titleLower.includes('tube') || titleLower.includes('youtube') || titleLower.includes('video') || titleLower.includes('metube')) {
      return '/images/iatube.jpg';
    }
    
    if (titleLower.includes('pdf') || titleLower.includes('pdf+')) {
      return '/images/pdf-plus.jpg';
    }
    
    if (titleLower.includes('psi') || titleLower.includes('transfer')) {
      return '/images/psitransfer.jpg';
    }
    
    if (titleLower.includes('librespeed')) {
      return '/images/librespeed.jpg'; // Utiliser l'image spécifique librespeed.jpg
    }
    
    
    if (titleLower.includes('canvas') || titleLower.includes('framework')) {
      return '/images/canvas-framework.jpg'; // Utiliser l'image spécifique canvas-framework.jpg
    }
    
    if (titleLower.includes('whisper') || titleLower.includes('transcription') || titleLower.includes('audio')) {
      return '/images/module-visuals/whisper-module.svg'; // Utiliser l'image SVG Whisper
    }
    
    if (titleLower.includes('meeting') || titleLower.includes('reports') || titleLower.includes('meeting-reports')) {
      return '/images/module-visuals/meeting-reports-module.svg'; // Utiliser l'image SVG Meeting Reports
    }
    
    if (titleLower.includes('animagine') || titleLower.includes('animaginexl') || titleLower.includes('animagine-xl') || idLower === 'animagine-xl' || idLower === 'animaginexl') {
      return '/images/animagine-xl.jpg'; // Image HD de style manga
    }
    
    if (titleLower.includes('sentinelle') || idLower === 'sentinelle-numerique' || idLower === 'sentinellenumerique') {
      return '/images/sentinelle-numerique.jpg';
    }

    if (idLower === 'vote' || titleLower.includes('vote en ligne') || (titleLower.includes('vote') && titleLower.includes('scrutin'))) {
      return '/images/vote-en-ligne.svg';
    }

    if (idLower === 'reveil-intelligent' || titleLower.includes('réveil intelligent') || titleLower.includes('reveil intelligent')) {
      return '/images/reveil-intelligent.svg';
    }

    if (idLower === 'resas-system' || titleLower.includes('réservation matériel') || titleLower.includes('reservation materiel')) {
      return '/images/resas-system.svg';
    }

    if (idLower === 'cv-generator' || titleLower.includes('générateur de cv') || titleLower.includes('cv ia')) {
      return '/images/cv-generator.svg';
    }

    if (
      idLower === 'favoris' ||
      titleLower.includes('favoris') ||
      titleLower.includes('gestion de favoris') ||
      titleLower.includes('signets')
    ) {
      return '/images/favoris.jpg';
    }

    if (imageUrl && imageUrl.startsWith('/')) {
      return imageUrl;
    }
    
    // Image par défaut pour tous les autres modules
    return '/images/module-visuals/generic-module.svg';
  };

  // Forcer l'utilisation des images JPG simples - éliminer les zones noires
  const imageUrl = getModuleImage(module.title, module.image_url, module.id);

  // Supprimer la gestion d'erreur qui empêche l'affichage des images
  // const handleImageError = () => {
  //   setImageError(true);
  // };

  // Déterminer le style du prix
  const numericPrice =
    typeof effectiveModulePrice === 'string' ? parseFloat(effectiveModulePrice) : effectiveModulePrice;
  const isFree = numericPrice === 0 || numericPrice === null || numericPrice === undefined || isNaN(numericPrice);
  const priceStyle = isFree 
    ? "bg-green-100 text-green-800 border-green-200" 
    : "bg-blue-100 text-blue-800 border-blue-200";

  // Vérifier si c'est le module librespeed pour appliquer un style spécial
  const isLibrespeed = module.title.toLowerCase().includes('librespeed') || module.id === 'librespeed';
  
  // Vérifier si c'est le module psitransfer pour appliquer un style spécial
  const isPsitransfer = module.title.toLowerCase().includes('psitransfer') || module.title.toLowerCase().includes('psi') || module.id === 'psitransfer';
  
  // Vérifier si c'est le module PDF+ pour appliquer un style spécial
  const isPdfPlus = module.title.toLowerCase().includes('pdf') || module.title.toLowerCase().includes('pdf+') || module.id === 'pdf';
  
  // Vérifier si c'est le module MeTube pour appliquer un style spécial
  const isMeTube = module.title.toLowerCase().includes('metube') || module.title.toLowerCase().includes('tube') || module.id === 'metube';
  
  // Vérifier si c'est le module CogStudio pour appliquer un style spécial
  const isCogStudio = module.title.toLowerCase().includes('cogstudio') || module.title.toLowerCase().includes('cog') || module.id === 'cogstudio';
  
  
  // Vérifier si c'est le module ComfyUI IA pour appliquer un style spécial
  const isComfyUI = module.title.toLowerCase().includes('comfyui') || module.title.toLowerCase().includes('comfy') || module.id === 'comfyui';
  
  // Vérifier si c'est le module Stable Diffusion IA pour appliquer un style spécial
  const isStableDiffusion = module.title.toLowerCase().includes('stable diffusion') || module.title.toLowerCase().includes('stable') || module.title.toLowerCase().includes('diffusion') || module.id === 'stablediffusion';
  
  // Vérifier si c'est le module RuinedFooocus IA pour appliquer un style spécial
  const isRuinedFooocus = module.title.toLowerCase().includes('ruinedfooocus') || module.title.toLowerCase().includes('ruined') || module.title.toLowerCase().includes('fooocus') || module.id === 'ruinedfooocus';
  
  // Vérifier si c'est le module AnimagineXL pour appliquer un style spécial
  const isAnimagineXL = module.title.toLowerCase().includes('animagine') || module.title.toLowerCase().includes('animaginexl') || module.title.toLowerCase().includes('animagine-xl') || module.id === 'animagine-xl' || module.id === 'animaginexl';
  
  
  // Vérifier si c'est le module QRcodes dynamiques pour appliquer un style spécial
  const isQRCodes = module.title.toLowerCase().includes('qrcodes') || module.title.toLowerCase().includes('qr codes') || module.title.toLowerCase().includes('qr-codes') || module.title.toLowerCase().includes('qrcode') || module.id === 'qrcodes';
  
  
  // Vérifier si c'est le module Whisper IA pour appliquer un style spécial
  const isWhisper = module.title.toLowerCase().includes('whisper') || module.title.toLowerCase().includes('transcription') || module.id === 'whisper';
  
  
  // Vérifier si c'est le module IA Photo pour appliquer un style spécial
  const isIAPhoto = module.title.toLowerCase().includes('ia photo') || module.title.toLowerCase().includes('iaphoto') || module.title.toLowerCase().includes('photo') || module.id === 'iaphoto';
  
  // Vérifier si c'est le module IA Tube pour appliquer un style spécial
  const isIATube = module.title.toLowerCase().includes('ia tube') || module.title.toLowerCase().includes('iatube') || module.title.toLowerCase().includes('tube') || module.id === 'iatube';
  
  // Vérifier si c'est le module Stirling PDF pour appliquer un style spécial
  const isStirlingPDF = module.title.toLowerCase().includes('stirling') || module.title.toLowerCase().includes('stirling pdf') || module.id === 'stirling';
  
  // Vérifier si c'est le module Meeting Reports pour appliquer un style spécial
  const isMeetingReports = module.title.toLowerCase().includes('meeting reports') || module.title.toLowerCase().includes('meeting') || module.id === 'meeting-reports';
  
  // Vérifier si c'est le module Hunyuan 3D pour appliquer un style spécial
  const isHunyuan3D = module.title.toLowerCase().includes('hunyuan') || module.title.toLowerCase().includes('hunyuan3d') || module.title.toLowerCase().includes('3d') || module.id === 'hunyuan3d';
  
  // Vérifier si c'est le module Apprendre le Code aux enfants pour appliquer un style spécial
  const isCodeLearning = (module.title.toLowerCase().includes('apprendre') && module.title.toLowerCase().includes('code')) || module.title.toLowerCase().includes('code learning') || module.title.toLowerCase().includes('code-learning') || module.id === 'code-learning';
  
  // Vérifier si c'est le module Apprendre Autrement pour appliquer un style spécial
  const isApprendreAutrement = (module.title.toLowerCase().includes('apprendre autrement') || module.title.toLowerCase().includes('apprendre-autrement')) && !isCodeLearning || module.id === 'apprendre-autrement';
  
  // Vérifier si c'est le module Home Assistant pour appliquer un style spécial
  const isHomeAssistant = module.title.toLowerCase().includes('home assistant') || module.title.toLowerCase().includes('home-assistant') || module.title.toLowerCase().includes('domotisez votre habitat') || module.id === 'home-assistant' || module.id === 'homeassistant';
  
  // Vérifier si c'est le module Services de l'Administration pour appliquer un style spécial
  const isAdministration = module.title.toLowerCase().includes('administration') || module.title.toLowerCase().includes('services administratifs') || module.id === 'administration';
  
  // Vérifier si c'est le module Générateur de prompts pour appliquer un style spécial
  const isPromptGenerator = module.title.toLowerCase().includes('prompt') || module.title.toLowerCase().includes('générateur de prompts') || module.id === 'prompt-generator';

  const isCvGenerator =
    module.id === 'cv-generator' ||
    module.title.toLowerCase().includes('générateur de cv') ||
    module.title.toLowerCase().includes('cv ia');
  
  // Vérifier si c'est le module BiRefNet pour appliquer un style spécial
  const isBiRefNet = module.title.toLowerCase().includes('birefnet') || module.title.toLowerCase().includes('bi-refnet') || module.title.toLowerCase().includes('bi refnet') || module.id === 'birefnet';
  
  // Vérifier si c'est le module Isolation Vocale IA pour appliquer un style spécial
  const isVoiceIsolation = module.title.toLowerCase().includes('isolation vocale') || module.title.toLowerCase().includes('voice isolation') || module.title.toLowerCase().includes('voice-isolation') || module.id === 'voice-isolation';

  const isTts =
    module.id === 'tts' ||
    module.title.toLowerCase().includes('synthèse vocale') ||
    module.title.toLowerCase().includes('synthese vocale') ||
    module.title.toLowerCase().includes('text to speech') ||
    module.title.toLowerCase().includes('text-to-speech') ||
    module.title.toLowerCase().includes('(tts)');
  
  // Vérifier si c'est le module PhotoMaker pour appliquer un style spécial
  const isPhotoMaker = module.title.toLowerCase().includes('photomaker') || module.title.toLowerCase().includes('photo maker') || module.title.toLowerCase().includes('photo-maker') || module.id === 'photomaker';
  
  // Vérifier si c'est le module Florence-2 pour appliquer un style spécial
  const isFlorence2 = module.title.toLowerCase().includes('florence-2') || module.title.toLowerCase().includes('florence 2') || module.title.toLowerCase().includes('florence2') || module.id === 'florence-2';

  const isMuseTalk = module.title.toLowerCase().includes('musetalk') || module.title.toLowerCase().includes('muse talk') || module.id === 'musetalk';

  const isPhotoVivante =
    module.title.toLowerCase().includes('photo vivante') ||
    module.title.toLowerCase().includes('photo-vivante') ||
    module.id === 'photo-vivante';
  
  // Vérifier si c'est le module Détecteur de Contenu IA pour appliquer un style spécial
  const isAIDetector = module.title.toLowerCase().includes('détecteur') || module.title.toLowerCase().includes('detecteur') || module.title.toLowerCase().includes('ai detector') || module.title.toLowerCase().includes('contenu ia') || module.id === 'ai-detector';

  // Vérifier si c'est le module Sentinelle Numérique (cybersécurité, fin de vie numérique)
  const isSentinelleNumerique = module.title.toLowerCase().includes('sentinelle') || module.title.toLowerCase().includes('sentinelle numérique') || module.id === 'sentinelle-numerique' || module.id === 'sentinellenumerique';

  // Vérifier si c'est le module Photobooth (mariage, événement)
  const isPhotobooth = module.title.toLowerCase().includes('photobooth') || module.title.toLowerCase().includes('photo booth') || module.id === 'photobooth';

  const isFavoris =
    module.id === 'favoris' ||
    module.title.toLowerCase().includes('favoris') ||
    module.title.toLowerCase().includes('gestion de favoris') ||
    module.title.toLowerCase().includes('signets');

  const displayTitle = getPhotoboothModuleDisplayTitle(module);

  // Vote en ligne (outil événement, même famille que Photobooth)
  const isVote =
    module.id === 'vote' ||
    module.title.toLowerCase().includes('vote en ligne') ||
    (module.title.toLowerCase().includes('vote') && module.title.toLowerCase().includes('scrutin'));

  const isReveilIntelligent =
    module.id === 'reveil-intelligent' ||
    module.title.toLowerCase().includes('réveil intelligent') ||
    module.title.toLowerCase().includes('reveil intelligent');

  const isResasSystem =
    module.id === 'resas-system' ||
    module.title.toLowerCase().includes('réservation matériel') ||
    module.title.toLowerCase().includes('reservation materiel');
  
  // Debug temporaire pour Home Assistant - LOG TRÈS VISIBLE
  if (module.id === 'home-assistant' || module.title.toLowerCase().includes('home') || module.title.toLowerCase().includes('domotisez')) {
    console.log('%c🔍 Home Assistant détecté:', 'color: orange; font-size: 16px; font-weight: bold;', { id: module.id, title: module.title, isHomeAssistant, imageUrl });
    if (!isHomeAssistant) {
      console.warn('%c⚠️ Home Assistant NON détecté malgré l\'ID/titre correspondant!', 'color: red; font-size: 14px; font-weight: bold;', { 
        id: module.id, 
        title: module.title,
        checks: {
          idMatch: module.id === 'home-assistant',
          titleIncludesHome: module.title.toLowerCase().includes('home assistant'),
          titleIncludesDomotisez: module.title.toLowerCase().includes('domotisez votre habitat')
        }
      });
    }
  }
  
  // Debug temporaire
  if (module.id === 'code-learning' || module.title.toLowerCase().includes('apprendre')) {
    console.log('🔍 Code Learning détecté:', { id: module.id, title: module.title, isCodeLearning });
  }

  // Style Claid.ai inspiré - design épuré et moderne
  const useClaidStyle = true; // Flag pour activer le style Claid.ai
  
  if (useClaidStyle) {
    const claidImageSrc = isHunyuan3D
      ? '/images/hunyuan3d.jpg'
      : isComfyUI
        ? '/images/comfyui.jpg'
        : isStableDiffusion
          ? '/images/stablediffusion.jpg'
        : isMeetingReports
          ? '/images/compte-rendu.jpg'
        : isApprendreAutrement
          ? '/images/apprendre-autrement.jpg'
        : isCodeLearning
          ? '/images/apprendre-le-code.jpg'
        : isHomeAssistant
          ? '/images/home-assistant.jpg'
        : isLibrespeed
          ? '/images/librespeed.jpg'
        : isMeTube
          ? '/images/metube.jpg'
        : isPdfPlus
          ? '/images/pdf.jpg'
        : isPsitransfer
          ? '/images/psitransfer.jpg'
        : isQRCodes
          ? '/images/qrcodes.jpg'
        : isAdministration
          ? '/images/administratifs.jpg'
        : isRuinedFooocus
          ? '/images/ruinedfooocus.jpg'
          : isWhisper
            ? '/images/whisper.jpg'
            : isTts
              ? '/images/whisper.jpg'
            : isVoiceIsolation
              ? '/images/demucs.jpg'
              : isPromptGenerator
                ? '/images/prompts-generator.jpg'
                : isBiRefNet
                  ? '/images/birefnet.jpg'
                  : isPhotoMaker
                    ? '/images/photomaker.jpg'
                    : isMuseTalk
                      ? '/images/musetalk.jpg'
                      : isPhotoVivante
                        ? '/images/photo-vivante.jpg'
                      : isFlorence2
                        ? '/images/florence-2.jpg'
                        : isSentinelleNumerique
                          ? '/images/sentinelle-numerique.jpg'
                          : isAIDetector
                            ? '/images/iapasia.jpg'
                            : isPhotobooth
                              ? '/images/photobooth.png'
                              : isVote
                                ? '/images/vote-en-ligne.svg'
                                : isReveilIntelligent
                                  ? '/images/reveil-intelligent.svg'
                                  : isResasSystem
                                  ? '/images/resas-system.svg'
                                  : isCvGenerator
                                    ? '/images/cv-generator.svg'
                                    : isFavoris
                                      ? '/images/favoris.jpg'
                                      : typeof module.image_url === 'string' && module.image_url.trim().startsWith('/')
                                        ? module.image_url.trim()
                                        : '/images/animagine-xl.jpg';

    // Déterminer les badges selon le type de module (style Claid.ai : badge violet "New")
    const getBadgeLabel = () => {
      if (isStableDiffusion || isComfyUI || isAnimagineXL) return { text: 'Top seller', show: true };
      if (isRuinedFooocus || isCogStudio || isMeetingReports || isHunyuan3D || isSentinelleNumerique || isCvGenerator) return { text: 'New', show: true };
      return { text: null, show: false };
    };
    
    const badge = getBadgeLabel();
    
    return (
      <div className={`bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden border border-gray-100 group ${isVote ? 'ring-2 ring-indigo-400/45' : ''} ${isReveilIntelligent ? 'ring-2 ring-violet-400/45' : ''} ${isResasSystem ? 'ring-2 ring-purple-400/45' : ''} ${isFavoris ? 'ring-2 ring-amber-300/60' : ''}`}>
        <Link href={`/card/${moduleSlug}`} prefetch={false} className="block">
          {/* Zone visuelle - style Claid.ai avec image illustrative */}
          <div
            className={`relative h-56 overflow-hidden ${isFavoris ? 'bg-gradient-to-br from-violet-900 via-indigo-950 to-slate-900' : 'bg-gray-50'}`}
          >
            {/* Image de fond - style Claid.ai (images dédiées par module, sinon animagine-xl.jpg) */}
            <img 
              src={claidImageSrc}
              alt={displayTitle}
              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              style={{ 
                filter: isFavoris
                  ? 'brightness(1.05) contrast(1.08) saturate(1.1)'
                  : 'brightness(1.1) contrast(1.05) saturate(1.05)',
                opacity: 1
              }}
              loading="lazy"
              onError={(e) => {
                console.error('Erreur de chargement de l\'image:', claidImageSrc);
                // Fallback vers un gradient si l'image ne charge pas
                e.currentTarget.style.display = 'none';
                const container = e.currentTarget.parentElement;
                if (container) {
                  container.style.background = isFavoris
                    ? 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 40%, #f59e0b 100%)'
                    : 'linear-gradient(135deg, #ec4899 0%, #f43f5e 25%, #a855f7 50%, #6366f1 100%)';
                }
              }}
            />
            {isFavoris && (
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-950/50 via-transparent to-amber-500/10" />
            )}
          </div>
        </Link>

        {/* Contenu - style Claid.ai épuré */}
        <div className="p-6">
          <Link href={`/card/${moduleSlug}`} prefetch={false} className="block group">
            {/* Titre avec badge - style Claid.ai */}
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                {displayTitle}
              </h3>
              {badge.show && (
                <span className="bg-purple-600 text-white text-xs font-semibold px-2 py-0.5 rounded">
                  {badge.text}
                </span>
              )}
            </div>
            
            {/* Description - style Claid.ai (texte gris, concis) */}
            <p className="text-gray-700 text-sm mb-6 line-clamp-3 leading-relaxed">
              {isVote
                ? 'Scrutins avec PIN organisateur, participants, lien public et QR code — un vote par appareil, données sur Supabase.'
                : isReveilIntelligent
                  ? 'Réveil mobile avec météo, jours fériés et vacances scolaires (zones A, B, C) — messages de réveil contextuels.'
                  : isResasSystem
                ? 'Réservation de matériels, calendrier en temps réel, notifications et suivi des emprunts et retours.'
                : isSentinelleNumerique
                ? "Cybersécurité personnelle et processus de fin de vie numérique: audit sécurité, plan de transmission et actions post-événement."
                : isFavoris
                  ? 'Tableau de bord personnel de liens synchronisé avec votre compte, classé par catégories avec assistant IA.'
                : (module.subtitle || module.description)}
            </p>
          </Link>

          {/* Footer avec CTA - style Claid.ai (juste "Explore →" en bas à gauche) */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <span className={`text-base font-semibold ${
                isFree ? 'text-green-600' : 'text-gray-700'
              }`}>
                {isFree
                  ? FREE_UNLIMITED_ACCESS_LABEL
                  : isSentinelleNumerique || isVote
                  ? '10 crédits'
                  : isResasSystem || isMuseTalk || isPhotoVivante
                    ? '100 crédits'
                    : formatPrice(effectiveModulePrice)}
              </span>
            </div>
            
            <Link
              href={`/card/${moduleSlug}`}
              prefetch={false}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1 group/btn"
            >
              <span>Explore</span>
              <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 ${isLibrespeed ? 'ring-2 ring-blue-500 ring-opacity-50' : ''} ${isPsitransfer ? 'ring-2 ring-green-500 ring-opacity-50' : ''} ${isPdfPlus ? 'ring-2 ring-red-500 ring-opacity-50' : ''} ${isMeTube ? 'ring-2 ring-purple-500 ring-opacity-50' : ''} ${isCogStudio ? 'ring-2 ring-indigo-500 ring-opacity-50' : ''} ${isComfyUI ? 'ring-2 ring-teal-500 ring-opacity-50' : ''} ${isStableDiffusion ? 'ring-2 ring-emerald-500 ring-opacity-50' : ''} ${isRuinedFooocus ? 'ring-2 ring-violet-500 ring-opacity-50' : ''} ${isAnimagineXL ? 'ring-2 ring-pink-500 ring-opacity-50' : ''} ${isQRCodes ? 'ring-2 ring-slate-500 ring-opacity-50' : ''} ${isWhisper ? 'ring-2 ring-blue-500 ring-opacity-50' : ''} ${isIAPhoto ? 'ring-2 ring-pink-500 ring-opacity-50' : ''} ${isIATube ? 'ring-2 ring-red-500 ring-opacity-50' : ''} ${isStirlingPDF ? 'ring-2 ring-gray-500 ring-opacity-50' : ''} ${isMeetingReports ? 'ring-2 ring-emerald-500 ring-opacity-50' : ''} ${isHunyuan3D ? 'ring-2 ring-purple-500 ring-opacity-50' : ''} ${isCodeLearning ? 'ring-2 ring-blue-500 ring-opacity-50' : ''} ${isApprendreAutrement ? 'ring-2 ring-purple-500 ring-opacity-50' : ''} ${isHomeAssistant ? 'ring-2 ring-orange-500 ring-opacity-50' : ''} ${isAdministration ? 'ring-2 ring-blue-500 ring-opacity-50' : ''} ${isPromptGenerator ? 'ring-2 ring-purple-500 ring-opacity-50' : ''} ${isAIDetector ? 'ring-2 ring-indigo-500 ring-opacity-50' : ''} ${isSentinelleNumerique ? 'ring-2 ring-teal-500 ring-opacity-50' : ''}`}>
      
      {/* Image du module - Cliquable */}
      <Link href={`/card/${moduleSlug}`} prefetch={false} className="block">
        <div 
          className={`relative h-48 cursor-pointer group overflow-hidden ${
            isAnimagineXL ? '' :
            isStableDiffusion ? 'bg-gradient-to-br from-emerald-400 via-teal-500 via-cyan-500 to-blue-600' :
            isComfyUI ? 'bg-gradient-to-br from-teal-400 via-cyan-500 via-blue-500 to-indigo-600' :
            isRuinedFooocus ? 'bg-gradient-to-br from-violet-400 via-purple-500 via-fuchsia-500 to-pink-600' :
            isAIDetector ? 'bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700' : 
            isMeetingReports ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700' : 
            isHunyuan3D ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700' : 
            isCodeLearning ? 'bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600' : 
            isApprendreAutrement ? 'bg-gradient-to-br from-purple-500 via-pink-600 to-orange-500' : 
            isPromptGenerator ? 'bg-gradient-to-br from-purple-500 via-pink-600 to-orange-500' : 
            isCvGenerator ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-800' :
            isHomeAssistant ? 'bg-gradient-to-br from-orange-400 via-red-500 to-blue-600' : 
            isAdministration ? 'bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600' :
            isSentinelleNumerique ? 'bg-gradient-to-br from-teal-500 via-cyan-600 to-blue-600' :
            isMeTube ? 'bg-gradient-to-br from-red-500 via-pink-600 to-purple-600' :
            isLibrespeed ? 'bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600' : 
            'bg-gradient-to-br from-blue-50 to-indigo-100'
          }`} 
          style={isHomeAssistant ? { 
            background: 'linear-gradient(to bottom right, #fb923c, #ef4444, #2563eb)',
            backgroundImage: 'none'
          } : isAnimagineXL ? {
            background: 'transparent',
            backgroundImage: 'none'
          } : isStableDiffusion ? {
            background: 'linear-gradient(135deg, #34d399 0%, #14b8a6 25%, #06b6d4 50%, #3b82f6 100%)',
            backgroundImage: 'none'
          } : isComfyUI ? {
            background: 'linear-gradient(135deg, #2dd4bf 0%, #06b6d4 25%, #3b82f6 50%, #4f46e5 100%)',
            backgroundImage: 'none'
          } : isRuinedFooocus ? {
            background: 'linear-gradient(135deg, #a78bfa 0%, #9333ea 25%, #d946ef 50%, #ec4899 100%)',
            backgroundImage: 'none'
          } : {}}
        >
          {/* Particules animées pour Meeting Reports */}
          {isMeetingReports && (
            <>
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
            </>
          )}
          
          {/* Particules animées pour Home Assistant */}
          {isHomeAssistant && (
            <>
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
            </>
          )}
          
          {/* Particules animées pour Administration */}
          {isAdministration && (
            <>
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
                <div className="absolute top-32 left-1/2 w-1.5 h-1.5 bg-blue-300/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-32 right-1/4 w-1 h-1 bg-indigo-300/30 rounded-full animate-bounce"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
            </>
          )}
          
          {/* Particules animées pour Générateur de prompts */}
          {isPromptGenerator && (
            <>
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
                <div className="absolute top-32 left-1/2 w-1.5 h-1.5 bg-purple-300/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-32 right-1/4 w-1 h-1 bg-pink-300/30 rounded-full animate-bounce"></div>
                <div className="absolute top-16 left-1/3 w-1 h-1 bg-orange-300/30 rounded-full animate-pulse"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
              {/* Icône centrale pour Générateur de prompts */}
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-6 shadow-2xl border-4 border-purple-500/20">
                  <span className="text-6xl">📝</span>
                </div>
              </div>
            </>
          )}
          
          {isCvGenerator && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="bg-white/95 backdrop-blur-sm rounded-full p-6 shadow-2xl border-4 border-blue-500/20">
                <span className="text-6xl">📄</span>
              </div>
            </div>
          )}
          
          {module.youtube_url && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                {/* Icône Play en CSS */}
                <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
              </div>
            </div>
          )}
          
          {/* Particules animées pour les modules créatifs */}
          {(isStableDiffusion || isComfyUI || isRuinedFooocus || isAnimagineXL) && (
            <>
              <div className="absolute inset-0">
                <div className="absolute top-8 left-8 w-3 h-3 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute top-16 right-12 w-2 h-2 bg-white/40 rounded-full animate-bounce"></div>
                <div className="absolute bottom-12 left-1/4 w-2.5 h-2.5 bg-white/35 rounded-full animate-pulse"></div>
                <div className="absolute bottom-16 right-1/3 w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-2 h-2 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute top-24 right-1/4 w-1.5 h-1.5 bg-white/35 rounded-full animate-bounce"></div>
                <div className="absolute bottom-24 left-1/2 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute top-32 left-1/4 w-1 h-1 bg-white/40 rounded-full animate-bounce"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/20 via-transparent to-transparent"></div>
            </>
          )}

          {/* Image simple sans gestion d'erreur - forcer l'affichage (masquée pour les modules spéciaux) */}
          {!isLibrespeed && !isPsitransfer && !isPdfPlus && !isMeTube && !isCogStudio && !isComfyUI && !isStableDiffusion && !isRuinedFooocus && !isAnimagineXL && !isQRCodes && !isWhisper && !isIAPhoto && !isIATube && !isStirlingPDF && !isMeetingReports && !isHunyuan3D && !isCodeLearning && !isApprendreAutrement && !isHomeAssistant && !isAdministration && !isPromptGenerator && !isAIDetector && imageUrl && (
            <img 
              src={imageUrl} 
              alt={displayTitle}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          )}
          
          {/* Overlay au survol - seulement pour les modules non-spéciaux */}
          {!isLibrespeed && !isPsitransfer && !isPdfPlus && !isMeTube && !isCogStudio && !isComfyUI && !isStableDiffusion && !isRuinedFooocus && !isAnimagineXL && !isQRCodes && !isWhisper && !isIAPhoto && !isIATube && !isStirlingPDF && !isMeetingReports && !isHunyuan3D && !isCodeLearning && !isHomeAssistant && !isAdministration && !isPromptGenerator && !isAIDetector && (
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white bg-opacity-90 rounded-full p-3">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
            </div>
          )}
          
                     {/* Style spécial pour librespeed - informations visibles en permanence */}
           {isLibrespeed ? (
             <>
               {/* Badge catégorie en haut à gauche */}
               <div className="absolute top-3 left-3 z-20">
                 <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                   {module.category}
                 </span>
               </div>
               
                               {/* Logo librespeed au centre */}
                <div className="absolute inset-0 flex items-center justify-center z-20">
                  <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-blue-500/20">
                    {/* Logo speedomètre librespeed fidèle au design original - plus grand */}
                    <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                      {/* Cercle extérieur gris */}
                      <circle cx="12" cy="12" r="10" stroke="#9CA3AF" strokeWidth="2" fill="none"/>
                      
                      {/* Graduations du speedomètre */}
                      <path d="M12 2 L12 4" stroke="#9CA3AF" strokeWidth="1"/>
                      <path d="M12 20 L12 22" stroke="#9CA3AF" strokeWidth="1"/>
                      <path d="M2 12 L4 12" stroke="#9CA3AF" strokeWidth="1"/>
                      <path d="M20 12 L22 12" stroke="#9CA3AF" strokeWidth="1"/>
                      
                      {/* Arc coloré orange/rouge pour la zone critique */}
                      <path 
                        d="M12 2 A10 10 0 0 1 20 12" 
                        stroke="url(#gradient)" 
                        strokeWidth="3" 
                        fill="none"
                        strokeLinecap="round"
                      />
                      
                      {/* Aiguille bleue */}
                      <path 
                        d="M12 12 L18 8" 
                        stroke="#2563EB" 
                        strokeWidth="2" 
                        strokeLinecap="round"
                      />
                      
                      {/* Point central */}
                      <circle cx="12" cy="12" r="2" fill="#2563EB"/>
                      
                      {/* Indicateurs digitaux en bas */}
                      <rect x="8" y="16" width="1" height="1" fill="#9CA3AF"/>
                      <rect x="10" y="16" width="1" height="1" fill="#9CA3AF"/>
                      <rect x="12" y="16" width="1" height="1" fill="#9CA3AF"/>
                      <rect x="14" y="16" width="1" height="1" fill="#9CA3AF"/>
                      
                      {/* Gradient pour l'arc coloré */}
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#F59E0B"/>
                          <stop offset="100%" stopColor="#EF4444"/>
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
               
                               {/* Badge prix et nom du module en haut à droite */}
                <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                    LibreSpeed
                  </span>
                  <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                    {formatPrice(effectiveModulePrice)}
                  </span>
                </div>
              
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "FEATURED" pour librespeed */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    ⭐ FEATURED
                  </span>
                </div>
              </div>
            </>
          ) : isPsitransfer ? (
            <>
              {/* Style spécial pour PsiTransfer - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-green-500 to-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo PsiTransfer au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-green-500/20">
                  {/* Logo PsiTransfer avec icône de transfert de fichiers */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#10B981" stroke="#059669" strokeWidth="1"/>
                    
                    {/* Icône de dossier/upload */}
                    <rect x="6" y="8" width="12" height="8" rx="1" fill="white" opacity="0.9"/>
                    <path d="M8 8 L8 6 C8 5.44772 8.44772 5 9 5 L15 5 C15.5523 5 16 5.44772 16 6 L16 8" fill="white" opacity="0.9"/>
                    
                    {/* Flèches de transfert */}
                    <path d="M7 12 L17 12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M12 7 L17 12 L12 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M12 7 L7 12 L12 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    
                    {/* Points de connexion */}
                    <circle cx="7" cy="12" r="1" fill="white"/>
                    <circle cx="17" cy="12" r="1" fill="white"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-green-500 to-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  PSITransfer
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "SECURE" pour PsiTransfer */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-green-400 to-teal-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🔒 SECURE
                  </span>
                </div>
              </div>
            </>
          ) : isPdfPlus ? (
            <>
              {/* Style spécial pour PDF+ - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo PDF+ au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-red-500/20">
                  {/* Logo PDF+ avec icône de document PDF */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Document PDF */}
                    <rect x="4" y="2" width="16" height="20" rx="2" fill="#EF4444" stroke="#DC2626" strokeWidth="1"/>
                    
                    {/* Lignes de texte */}
                    <path d="M8 6 L16 6" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M8 10 L16 10" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M8 14 L12 14" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M8 18 L14 18" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                    
                    {/* Icône "+" pour PDF+ */}
                    <circle cx="18" cy="6" r="3" fill="#DC2626" stroke="white" strokeWidth="1"/>
                    <path d="M18 4.5 L18 7.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M16.5 6 L19.5 6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    
                    {/* Indicateurs de fonctionnalités PDF */}
                    <rect x="6" y="8" width="2" height="2" fill="white" opacity="0.7"/>
                    <rect x="10" y="8" width="2" height="2" fill="white" opacity="0.7"/>
                    <rect x="14" y="8" width="2" height="2" fill="white" opacity="0.7"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  PDF+
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "POWERFUL" pour PDF+ */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-red-400 to-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    ⚡ POWERFUL
                  </span>
                </div>
              </div>
            </>
          ) : isMeTube ? (
            <>
              {/* Style spécial pour MeTube - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo MeTube au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-purple-500/20">
                  {/* Logo MeTube avec icône de vidéo et téléchargement */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#8B5CF6" stroke="#7C3AED" strokeWidth="1"/>
                    
                    {/* Icône de vidéo/play */}
                    <rect x="6" y="8" width="12" height="8" rx="1" fill="white" opacity="0.9"/>
                    <polygon points="10,10 10,14 14,12" fill="#8B5CF6"/>
                    
                    {/* Flèche de téléchargement */}
                    <path d="M12 16 L12 20" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M9 17 L12 20 L15 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    
                    {/* Indicateurs de qualité vidéo */}
                    <rect x="7" y="6" width="2" height="1" fill="white" opacity="0.7"/>
                    <rect x="10" y="6" width="2" height="1" fill="white" opacity="0.7"/>
                    <rect x="13" y="6" width="2" height="1" fill="white" opacity="0.7"/>
                    
                    {/* Point central pour le play */}
                    <circle cx="12" cy="12" r="1" fill="white" opacity="0.3"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  MeTube
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "FAST" pour MeTube */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-purple-400 to-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    ⚡ FAST
                  </span>
                </div>
              </div>
            </>
          ) : isCogStudio ? (
            <>
              {/* Style spécial pour CogStudio - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-indigo-500 to-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo CogStudio au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-indigo-500/20">
                  {/* Logo CogStudio avec icône d'IA/cerveau */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#6366F1" stroke="#4F46E5" strokeWidth="1"/>
                    
                    {/* Icône de cerveau/IA */}
                    <path d="M8 10 C8 8 9 7 10 7 L14 7 C15 7 16 8 16 10 C16 12 15 13 14 13 L10 13 C9 13 8 12 8 10" fill="white" opacity="0.9"/>
                    
                    {/* Connexions neurales */}
                    <path d="M7 9 L5 9" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M7 11 L5 11" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M17 9 L19 9" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M17 11 L19 11" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    
                    {/* Points de connexion */}
                    <circle cx="5" cy="9" r="1" fill="white"/>
                    <circle cx="5" cy="11" r="1" fill="white"/>
                    <circle cx="19" cy="9" r="1" fill="white"/>
                    <circle cx="19" cy="11" r="1" fill="white"/>
                    
                    {/* Indicateurs d'activité IA */}
                    <circle cx="12" cy="8" r="1" fill="white" opacity="0.7"/>
                    <circle cx="12" cy="16" r="1" fill="white" opacity="0.7"/>
                    <circle cx="8" cy="12" r="1" fill="white" opacity="0.7"/>
                    <circle cx="16" cy="12" r="1" fill="white" opacity="0.7"/>
                    
                    {/* Ligne centrale pour représenter la cognition */}
                    <path d="M10 10 L14 10" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M10 12 L14 12" stroke="white" strokeWidth="1" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "SMART" pour CogStudio */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-indigo-400 to-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🧠 SMART
                  </span>
                </div>
              </div>
            </>
          ) : isComfyUI ? (
            <>
              {/* Style spécial pour ComfyUI IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo ComfyUI IA au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-5 shadow-2xl border-4 border-teal-400/30 group-hover:scale-110 transition-transform duration-300">
                  {/* Logo ComfyUI IA avec icône d'interface modulaire améliorée */}
                  <svg className="w-20 h-20" viewBox="0 0 24 24" fill="none">
                    <defs>
                      <linearGradient id="comfyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#2dd4bf" />
                        <stop offset="50%" stopColor="#06b6d4" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                    {/* Cercle de fond avec gradient */}
                    <circle cx="12" cy="12" r="10" fill="url(#comfyGradient)" stroke="#0d9488" strokeWidth="1.5"/>
                    
                    {/* Interface modulaire - grille de base */}
                    <rect x="6" y="6" width="12" height="12" rx="1.5" fill="white" opacity="0.95"/>
                    
                    {/* Nœuds de l'interface avec couleurs vives */}
                    <circle cx="8" cy="8" r="2" fill="#2dd4bf" stroke="white" strokeWidth="1"/>
                    <circle cx="16" cy="8" r="2" fill="#06b6d4" stroke="white" strokeWidth="1"/>
                    <circle cx="8" cy="16" r="2" fill="#3b82f6" stroke="white" strokeWidth="1"/>
                    <circle cx="16" cy="16" r="2" fill="#2dd4bf" stroke="white" strokeWidth="1"/>
                    <circle cx="12" cy="12" r="2.5" fill="url(#comfyGradient)" stroke="white" strokeWidth="1.5"/>
                    
                    {/* Connexions entre nœuds avec gradient */}
                    <path d="M8 8 L12 12" stroke="url(#comfyGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M16 8 L12 12" stroke="url(#comfyGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M8 16 L12 12" stroke="url(#comfyGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M16 16 L12 12" stroke="url(#comfyGradient)" strokeWidth="2" strokeLinecap="round"/>
                    
                    {/* Points de connexion externes animés */}
                    <circle cx="6" cy="12" r="1" fill="#2dd4bf" opacity="0.8"/>
                    <circle cx="18" cy="12" r="1" fill="#06b6d4" opacity="0.8"/>
                    <circle cx="12" cy="6" r="1" fill="#3b82f6" opacity="0.8"/>
                    <circle cx="12" cy="18" r="1" fill="#2dd4bf" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "MODULAR" pour ComfyUI IA */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-teal-400 to-cyan-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🔧 MODULAR
                  </span>
                </div>
              </div>
            </>
          ) : isStableDiffusion ? (
            <>
              {/* Style spécial pour Stable Diffusion IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-emerald-500 to-green-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Stable Diffusion IA au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-5 shadow-2xl border-4 border-emerald-400/30 group-hover:scale-110 transition-transform duration-300">
                  {/* Logo Stable Diffusion IA avec icône de génération d'images avancée améliorée */}
                  <svg className="w-20 h-20" viewBox="0 0 24 24" fill="none">
                    <defs>
                      <linearGradient id="stableGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#34d399" />
                        <stop offset="50%" stopColor="#14b8a6" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                      <radialGradient id="stableRadial" cx="50%" cy="50%">
                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.3" />
                      </radialGradient>
                    </defs>
                    {/* Cercle de fond avec gradient */}
                    <circle cx="12" cy="12" r="10" fill="url(#stableGradient)" stroke="#059669" strokeWidth="1.5"/>
                    <circle cx="12" cy="12" r="10" fill="url(#stableRadial)"/>
                    
                    {/* Image générée - cadre avec ombre */}
                    <rect x="6" y="6" width="12" height="12" rx="2" fill="white" opacity="0.95" stroke="url(#stableGradient)" strokeWidth="1"/>
                    
                    {/* Éléments de l'image générée colorés */}
                    <circle cx="9" cy="9" r="2" fill="#34d399" stroke="white" strokeWidth="0.5"/>
                    <circle cx="15" cy="9" r="2" fill="#14b8a6" stroke="white" strokeWidth="0.5"/>
                    <circle cx="9" cy="15" r="2" fill="#06b6d4" stroke="white" strokeWidth="0.5"/>
                    <circle cx="15" cy="15" r="2" fill="#34d399" stroke="white" strokeWidth="0.5"/>
                    
                    {/* Lignes de connexion - diffusion avec gradient */}
                    <path d="M9 9 L15 15" stroke="url(#stableGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M15 9 L9 15" stroke="url(#stableGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M12 6 L12 18" stroke="url(#stableGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M6 12 L18 12" stroke="url(#stableGradient)" strokeWidth="2" strokeLinecap="round"/>
                    
                    {/* Particules de diffusion animées */}
                    <circle cx="12" cy="12" r="1.2" fill="#34d399"/>
                    <circle cx="8" cy="12" r="0.8" fill="#14b8a6" opacity="0.8"/>
                    <circle cx="16" cy="12" r="0.8" fill="#06b6d4" opacity="0.8"/>
                    <circle cx="12" cy="8" r="0.8" fill="#34d399" opacity="0.8"/>
                    <circle cx="12" cy="16" r="0.8" fill="#14b8a6" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                                 {/* Badge "STABLE" pour Stable Diffusion IA */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-emerald-400 to-cyan-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    ✨ STABLE
                  </span>
                </div>
              </div>
            </>
          ) : isRuinedFooocus ? (
            <>
              {/* Style spécial pour RuinedFooocus IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-violet-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo RuinedFooocus IA au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-5 shadow-2xl border-4 border-violet-400/30 group-hover:scale-110 transition-transform duration-300">
                  {/* Logo RuinedFooocus IA avec icône de génération d'images avancée améliorée */}
                  <svg className="w-20 h-20" viewBox="0 0 24 24" fill="none">
                    <defs>
                      <linearGradient id="ruinedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="50%" stopColor="#9333ea" />
                        <stop offset="100%" stopColor="#d946ef" />
                      </linearGradient>
                    </defs>
                    {/* Cercle de fond avec gradient */}
                    <circle cx="12" cy="12" r="10" fill="url(#ruinedGradient)" stroke="#7c3aed" strokeWidth="1.5"/>
                    
                    {/* Image générée - cadre avec ombre */}
                    <rect x="6" y="6" width="12" height="12" rx="2" fill="white" opacity="0.95" stroke="url(#ruinedGradient)" strokeWidth="1"/>
                    
                    {/* Éléments de l'image générée colorés */}
                    <circle cx="9" cy="9" r="2" fill="#a78bfa" stroke="white" strokeWidth="0.5"/>
                    <circle cx="15" cy="9" r="2" fill="#9333ea" stroke="white" strokeWidth="0.5"/>
                    <circle cx="9" cy="15" r="2" fill="#d946ef" stroke="white" strokeWidth="0.5"/>
                    <circle cx="15" cy="15" r="2" fill="#a78bfa" stroke="white" strokeWidth="0.5"/>
                    
                    {/* Lignes de connexion - diffusion avec gradient */}
                    <path d="M9 9 L15 15" stroke="url(#ruinedGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M15 9 L9 15" stroke="url(#ruinedGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M12 6 L12 18" stroke="url(#ruinedGradient)" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M6 12 L18 12" stroke="url(#ruinedGradient)" strokeWidth="2" strokeLinecap="round"/>
                    
                    {/* Particules de diffusion animées */}
                    <circle cx="12" cy="12" r="1.2" fill="#9333ea"/>
                    <circle cx="8" cy="12" r="0.8" fill="#a78bfa" opacity="0.8"/>
                    <circle cx="16" cy="12" r="0.8" fill="#d946ef" opacity="0.8"/>
                    <circle cx="12" cy="8" r="0.8" fill="#9333ea" opacity="0.8"/>
                    <circle cx="12" cy="16" r="0.8" fill="#a78bfa" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "FOCUSED" pour RuinedFooocus IA */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-violet-400 to-fuchsia-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎯 FOCUSED
                  </span>
                </div>
              </div>
            </>
          ) : isAnimagineXL ? (
            <>
              {/* Style AnimagineXL - Reconstruit avec photo HD de style manga */}
              
              {/* Container principal pour l'image de fond */}
              <div className="absolute inset-0 overflow-hidden">
                {/* Image de fond HD de style manga */}
                <img 
                  src="/images/animagine-xl.jpg" 
                  alt="Animagine XL - Style Manga"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                  style={{ 
                    zIndex: 0,
                    filter: 'brightness(1.3) contrast(1.2) saturate(1.2)',
                    opacity: 1
                  }}
                  loading="eager"
                  onError={(e) => {
                    console.error('Erreur de chargement de l\'image AnimagineXL: /images/animagine-xl.jpg');
                    // Afficher un gradient de fallback si l'image ne charge pas
                    const container = e.currentTarget.parentElement;
                    if (container) {
                      container.style.background = 'linear-gradient(135deg, #ec4899 0%, #f43f5e 25%, #a855f7 50%, #6366f1 100%)';
                    }
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-30">
                <span className="bg-white/97 backdrop-blur-md text-pink-600 text-xs font-bold px-3 py-1.5 rounded-full shadow-xl border border-pink-200/60">
                  {module.category}
                </span>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-30">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
              
              {/* Overlay "Generating..." en bas à gauche (exactement comme l'exemple) */}
              <div className="absolute bottom-4 left-4 z-30">
                <div className="bg-white/97 backdrop-blur-md rounded-xl px-4 py-2.5 shadow-xl border border-purple-200/70">
                  <div className="flex items-center gap-2.5">
                    <div className="flex gap-1.5">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{animationDelay: '0.15s'}}></div>
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
                    </div>
                    <span className="text-xs font-semibold text-purple-700 tracking-tight">Generating...</span>
                  </div>
                </div>
              </div>
              
              {/* Overlay avec sous-titre en bas - style professionnel (supprimé pour test) */}
              <div className="absolute bottom-0 left-0 right-0 p-4 z-20">
                {module.subtitle && (
                  <p className="text-white text-sm leading-relaxed drop-shadow-2xl line-clamp-2 mb-2.5 font-bold" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.6)' }}>
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "ANIME & MANGA" amélioré */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-pink-400 via-purple-500 to-indigo-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                    🎨 ANIME & MANGA
                  </span>
                </div>
              </div>
            </>
          ) : isQRCodes ? (
            <>
              {/* Style spécial pour QRcodes - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo QRcodes au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-green-500/20">
                  {/* Logo QRcodes avec icône de code QR */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#10B981" stroke="#059669" strokeWidth="1"/>
                    
                    {/* Icône de code QR */}
                    <rect x="4" y="4" width="16" height="16" rx="2" stroke="white" strokeWidth="2" fill="none"/>
                    
                    {/* Modules du QR Code */}
                    <rect x="6" y="6" width="2" height="2" fill="white"/>
                    <rect x="10" y="6" width="2" height="2" fill="white"/>
                    <rect x="14" y="6" width="2" height="2" fill="white"/>
                    <rect x="6" y="10" width="2" height="2" fill="white"/>
                    <rect x="10" y="10" width="2" height="2" fill="white"/>
                    <rect x="14" y="10" width="2" height="2" fill="white"/>
                    <rect x="6" y="14" width="2" height="2" fill="white"/>
                    <rect x="10" y="14" width="2" height="2" fill="white"/>
                    <rect x="14" y="14" width="2" height="2" fill="white"/>
                    
                    {/* Indicateurs de scan */}
                    <circle cx="8" cy="8" r="0.5" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="16" cy="8" r="0.5" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite" begin="0.3s"/>
                    </circle>
                    <circle cx="8" cy="16" r="0.5" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite" begin="0.6s"/>
                    </circle>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  QR Codes Dynamiques
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "FREE" pour QRcodes */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-green-400 to-emerald-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🆓 FREE
                  </span>
                </div>
              </div>
            </>
          ) : isWhisper ? (
            <>
              {/* Style spécial pour Whisper IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Whisper au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-blue-500/20">
                  {/* Logo Whisper avec icône de microphone et ondes sonores */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#3B82F6" stroke="#2563EB" strokeWidth="1"/>
                    
                    {/* Microphone central */}
                    <rect x="10" y="6" width="4" height="8" rx="2" fill="white"/>
                    <rect x="11" y="14" width="2" height="3" fill="white"/>
                    <rect x="9" y="17" width="6" height="1" fill="white"/>
                    
                    {/* Ondes sonores */}
                    <path d="M6 8 Q8 6 12 6 Q16 6 18 8" stroke="white" strokeWidth="2" fill="none" opacity="0.8"/>
                    <path d="M5 12 Q8 9 12 9 Q16 9 19 12" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <path d="M4 16 Q8 12 12 12 Q16 12 20 16" stroke="white" strokeWidth="2" fill="none" opacity="0.4"/>
                    
                    {/* Point central */}
                    <circle cx="12" cy="12" r="1" fill="white"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI POWERED" pour Whisper */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎤 AI POWERED
                  </span>
                </div>
              </div>
            </>
          ) : isIAPhoto ? (
            <>
              {/* Style spécial pour IA Photo - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-pink-500 to-rose-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo IA Photo au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-pink-500/20">
                  {/* Logo IA Photo avec icône d'appareil photo */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#EC4899" stroke="#DB2777" strokeWidth="1"/>
                    
                    {/* Appareil photo */}
                    <rect x="8" y="6" width="8" height="6" rx="1" fill="white" opacity="0.9"/>
                    <circle cx="12" cy="9" r="2" fill="#EC4899"/>
                    <rect x="9" y="12" width="6" height="1" fill="white" opacity="0.7"/>
                    
                    {/* Flash */}
                    <rect x="14" y="7" width="1" height="2" fill="white" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI PHOTO" pour IA Photo */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-pink-400 to-rose-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    📸 AI PHOTO
                  </span>
                </div>
              </div>
            </>
          ) : isIATube ? (
            <>
              {/* Style spécial pour IA Tube - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo IA Tube au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-red-500/20">
                  {/* Logo IA Tube avec icône de vidéo */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#EF4444" stroke="#DC2626" strokeWidth="1"/>
                    
                    {/* Bouton play */}
                    <path d="M9 7 L9 17 L17 12 Z" fill="white" opacity="0.9"/>
                    
                    {/* Ondes vidéo */}
                    <path d="M6 9 Q8 7 12 7 Q16 7 18 9" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <path d="M5 12 Q8 10 12 10 Q16 10 19 12" stroke="white" strokeWidth="2" fill="none" opacity="0.4"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI VIDEO" pour IA Tube */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-red-400 to-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎥 AI VIDEO
                  </span>
                </div>
              </div>
            </>
          ) : isStirlingPDF ? (
            <>
              {/* Style spécial pour Stirling PDF - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-gray-500 to-slate-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Stirling PDF au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-gray-500/20">
                  {/* Logo Stirling PDF avec icône de document */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#6B7280" stroke="#4B5563" strokeWidth="1"/>
                    
                    {/* Document PDF */}
                    <rect x="8" y="6" width="8" height="10" rx="1" fill="white" opacity="0.9"/>
                    <rect x="9" y="8" width="6" height="1" fill="#6B7280"/>
                    <rect x="9" y="10" width="6" height="1" fill="#6B7280"/>
                    <rect x="9" y="12" width="4" height="1" fill="#6B7280"/>
                    
                    {/* Badge PDF */}
                    <rect x="11" y="14" width="2" height="1" fill="#EF4444"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "PDF TOOLS" pour Stirling PDF */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-gray-400 to-slate-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    📄 PDF TOOLS
                  </span>
                </div>
              </div>
            </>
          ) : isStableDiffusion ? (
            <>
              {/* Style spécial pour Stable Diffusion IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-emerald-500 to-green-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Stable Diffusion au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-emerald-500/20">
                  {/* Logo Stable Diffusion avec icône de création d'images */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#10B981" stroke="#059669" strokeWidth="1"/>
                    
                    {/* Cadre d'image */}
                    <rect x="7" y="7" width="10" height="10" rx="1" fill="white" opacity="0.9"/>
                    
                    {/* Éléments créatifs - palette et pinceau */}
                    <circle cx="10" cy="10" r="1.5" fill="#10B981"/>
                    <circle cx="14" cy="10" r="1.5" fill="#059669"/>
                    <path d="M10 13 L14 13 L12 16 Z" fill="#10B981"/>
                    
                    {/* Étincelles de création */}
                    <circle cx="8" cy="8" r="0.5" fill="white" opacity="0.8"/>
                    <circle cx="16" cy="8" r="0.5" fill="white" opacity="0.8"/>
                    <circle cx="8" cy="16" r="0.5" fill="white" opacity="0.8"/>
                    <circle cx="16" cy="16" r="0.5" fill="white" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-emerald-500 to-green-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Stable diffusion
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI IMAGE" pour Stable Diffusion */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-emerald-400 to-green-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎨 AI IMAGE
                  </span>
                </div>
              </div>
            </>
          ) : isComfyUI ? (
            <>
              {/* Style spécial pour ComfyUI IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo ComfyUI au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-teal-500/20">
                  {/* Logo ComfyUI avec icône de workflow */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#14B8A6" stroke="#0D9488" strokeWidth="1"/>
                    
                    {/* Nœuds de workflow */}
                    <circle cx="8" cy="8" r="2" fill="white" opacity="0.9"/>
                    <circle cx="16" cy="8" r="2" fill="white" opacity="0.9"/>
                    <circle cx="8" cy="16" r="2" fill="white" opacity="0.9"/>
                    <circle cx="16" cy="16" r="2" fill="white" opacity="0.9"/>
                    <circle cx="12" cy="12" r="2.5" fill="white" opacity="0.9"/>
                    
                    {/* Connexions entre nœuds */}
                    <path d="M10 8 L14 8" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    <path d="M8 10 L10 10" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    <path d="M14 10 L16 10" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    <path d="M10 16 L14 16" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    <path d="M8 14 L10 14" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    <path d="M14 14 L16 14" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                    
                    {/* Flèches de flux */}
                    <path d="M9.5 8 L10.5 8" stroke="#14B8A6" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M13.5 8 L14.5 8" stroke="#14B8A6" strokeWidth="1" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  ComfyUI
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "WORKFLOW" pour ComfyUI */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-teal-400 to-cyan-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🔄 WORKFLOW
                  </span>
                </div>
              </div>
            </>
          ) : isWhisper ? (
            <>
              {/* Style spécial pour Whisper IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Whisper au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-blue-500/20">
                  {/* Logo Whisper avec icône de microphone et ondes sonores */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#3B82F6" stroke="#2563EB" strokeWidth="1"/>
                    
                    {/* Microphone central */}
                    <rect x="10" y="6" width="4" height="8" rx="2" fill="white" opacity="0.9"/>
                    <rect x="11" y="14" width="2" height="3" fill="white" opacity="0.9"/>
                    <rect x="9" y="17" width="6" height="1" fill="white" opacity="0.9"/>
                    
                    {/* Ondes sonores */}
                    <path d="M6 8 Q8 6 10 8 Q12 10 14 8 Q16 6 18 8" stroke="white" strokeWidth="1.5" fill="none" opacity="0.8"/>
                    <path d="M5 10 Q8 7 11 10 Q14 13 17 10 Q19 8 21 10" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6"/>
                    <path d="M4 12 Q8 8 12 12 Q16 16 20 12 Q22 10 24 12" stroke="white" strokeWidth="1.5" fill="none" opacity="0.4"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Whisper IA
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AUDIO TO TEXT" pour Whisper */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎤 AUDIO TO TEXT
                  </span>
                </div>
              </div>
            </>
          ) : isRuinedFooocus ? (
            <>
              {/* Style spécial pour Ruinedfooocus IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-violet-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Ruinedfooocus au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-violet-500/20">
                  {/* Logo Ruinedfooocus avec icône de création d'images simplifiée */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#8B5CF6" stroke="#7C3AED" strokeWidth="1"/>
                    
                    {/* Cadre d'image simplifié */}
                    <rect x="6" y="6" width="12" height="12" rx="2" fill="white" opacity="0.9"/>
                    
                    {/* Éléments de création simplifiés */}
                    <circle cx="9" cy="9" r="1.5" fill="#8B5CF6"/>
                    <circle cx="15" cy="9" r="1.5" fill="#7C3AED"/>
                    <path d="M9 12 L15 12" stroke="#8B5CF6" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M9 15 L12 15" stroke="#8B5CF6" strokeWidth="1.5" strokeLinecap="round"/>
                    
                    {/* Étoiles de créativité */}
                    <path d="M7 7 L7.5 8 L8 7 L7.5 6 Z" fill="white" opacity="0.8"/>
                    <path d="M16 7 L16.5 8 L17 7 L16.5 6 Z" fill="white" opacity="0.8"/>
                    <path d="M7 16 L7.5 17 L8 16 L7.5 15 Z" fill="white" opacity="0.8"/>
                    <path d="M16 16 L16.5 17 L17 16 L16.5 15 Z" fill="white" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-violet-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Ruinedfooocus
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "SIMPLE AI" pour Ruinedfooocus */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-violet-400 to-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    ✨ SIMPLE AI
                  </span>
                </div>
              </div>
            </>
          ) : isCogStudio ? (
            <>
              {/* Style spécial pour Cogstudio IA - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Cogstudio au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-indigo-500/20">
                  {/* Logo Cogstudio avec icône de vidéo et IA */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#6366F1" stroke="#4F46E5" strokeWidth="1"/>
                    
                    {/* Caméra vidéo */}
                    <rect x="7" y="8" width="10" height="7" rx="1" fill="white" opacity="0.9"/>
                    <rect x="8" y="9" width="8" height="5" rx="0.5" fill="#6366F1"/>
                    
                    {/* Objectif de caméra */}
                    <circle cx="12" cy="11.5" r="2" fill="white" opacity="0.9"/>
                    <circle cx="12" cy="11.5" r="1" fill="#6366F1"/>
                    
                    {/* Support de caméra */}
                    <rect x="11" y="15" width="2" height="2" fill="white" opacity="0.9"/>
                    
                    {/* Ondes d'IA */}
                    <path d="M4 6 Q6 4 8 6 Q10 8 12 6 Q14 4 16 6 Q18 8 20 6" stroke="white" strokeWidth="1.5" fill="none" opacity="0.8"/>
                    <path d="M3 8 Q6 5 9 8 Q12 11 15 8 Q18 5 21 8" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6"/>
                    
                    {/* Étoiles de créativité */}
                    <path d="M5 4 L5.5 5 L6 4 L5.5 3 Z" fill="white" opacity="0.8"/>
                    <path d="M18 4 L18.5 5 L19 4 L18.5 3 Z" fill="white" opacity="0.8"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Cogstudio IA
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI VIDEO" pour Cogstudio */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-indigo-400 to-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎬 AI VIDEO
                  </span>
                </div>
              </div>
            </>
          ) : isMeetingReports ? (
            <>
              {/* Style spécial pour Meeting Reports - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Meeting Reports au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-emerald-500/20">
                  {/* Logo Meeting Reports avec icône de microphone et document */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#10B981" stroke="#059669" strokeWidth="1"/>
                    
                    {/* Microphone stylisé */}
                    <path 
                      d="M12 2 C8 2 4 4 4 8 C4 12 8 14 12 14 C16 14 20 12 20 8 C20 4 16 2 12 2 Z" 
                      stroke="white" 
                      strokeWidth="2" 
                      fill="none"
                    />
                    <path 
                      d="M8 6 C8 8 10 10 12 10 C14 10 16 8 16 6" 
                      stroke="white" 
                      strokeWidth="2" 
                      fill="none"
                    />
                    <path 
                      d="M12 14 L12 20" 
                      stroke="white" 
                      strokeWidth="2" 
                      strokeLinecap="round"
                    />
                    <path 
                      d="M8 20 L16 20" 
                      stroke="white" 
                      strokeWidth="2" 
                      strokeLinecap="round"
                    />
                    
                    {/* Document de rapport */}
                    <rect x="2" y="16" width="8" height="6" rx="1" stroke="white" strokeWidth="2" fill="none"/>
                    <path d="M4 18 L6 18 M4 20 L8 20" stroke="white" strokeWidth="1"/>
                    
                    {/* Particules d'IA */}
                    <circle cx="6" cy="6" r="1" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="18" cy="6" r="1" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" begin="0.5s"/>
                    </circle>
                    <circle cx="6" cy="18" r="1" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" begin="1s"/>
                    </circle>
                    <circle cx="18" cy="18" r="1" fill="white" className="animate-pulse">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" begin="1.5s"/>
                    </circle>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Meeting Reports
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI POWERED" pour Meeting Reports */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-emerald-400 to-teal-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🤖 AI POWERED
                  </span>
                </div>
              </div>
            </>
          ) : isHunyuan3D ? (
            <>
              {/* Style spécial pour Hunyuan 3D - informations visibles en permanence */}
              {/* Graphiques d'arrière-plan 3D */}
              <div className="absolute inset-0 overflow-hidden">
                {/* Grille 3D en arrière-plan */}
                <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 200 200" preserveAspectRatio="none">
                  <defs>
                    <pattern id="grid3d" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="white" strokeWidth="0.5"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid3d)"/>
                </svg>
                
                {/* Formes 3D abstraites */}
                <div className="absolute top-4 left-4 w-16 h-16 border-2 border-white/30 transform rotate-45 opacity-30"></div>
                <div className="absolute bottom-4 right-4 w-12 h-12 border-2 border-white/30 transform -rotate-45 opacity-30"></div>
                <div className="absolute top-1/2 right-8 w-8 h-8 border-2 border-white/30 transform rotate-12 opacity-20"></div>
                
                {/* Particules animées pour Hunyuan 3D */}
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
                <div className="absolute top-1/4 right-1/4 w-1.5 h-1.5 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute bottom-1/4 left-1/3 w-1 h-1 bg-white/25 rounded-full animate-bounce"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
              
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Hunyuan 3D au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-purple-500/20">
                  {/* Logo Hunyuan 3D avec icône de cube 3D */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#9333EA" stroke="#7C3AED" strokeWidth="1"/>
                    
                    {/* Cube 3D stylisé */}
                    {/* Face avant */}
                    <path d="M8 10 L12 7 L16 10 L16 14 L12 17 L8 14 Z" fill="white" opacity="0.9"/>
                    {/* Face arrière */}
                    <path d="M12 7 L16 10 L16 14 L12 17 Z" fill="white" opacity="0.6"/>
                    {/* Face droite */}
                    <path d="M16 10 L20 7 L20 11 L16 14 Z" fill="white" opacity="0.7"/>
                    {/* Lignes de perspective */}
                    <path d="M8 10 L12 7" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M16 10 L20 7" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M16 14 L20 11" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M12 17 L20 11" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    
                    {/* Indicateurs 3D */}
                    <circle cx="10" cy="12" r="1" fill="white" opacity="0.8"/>
                    <circle cx="14" cy="12" r="1" fill="white" opacity="0.8"/>
                    <circle cx="12" cy="10" r="1" fill="white" opacity="0.8"/>
                    <circle cx="12" cy="14" r="1" fill="white" opacity="0.8"/>
                    
                    {/* Particules 3D */}
                    <circle cx="6" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="6" cy="18" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="18" r="0.8" fill="white" opacity="0.6"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Hunyuan 3D
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI POWERED" pour Hunyuan 3D */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-purple-400 to-indigo-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎨 AI POWERED
                  </span>
                </div>
              </div>
            </>
          ) : isCodeLearning ? (
            <>
              {/* Style spécial pour Apprendre le Code aux enfants - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Apprendre le Code aux enfants au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-blue-500/20">
                  {/* Logo Apprendre le Code aux enfants avec icône de code/programmation */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#3B82F6" stroke="#2563EB" strokeWidth="1"/>
                    
                    {/* Icône de code/programmation */}
                    {/* Crochets de code */}
                    <path d="M8 8 L6 12 L8 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                    <path d="M16 8 L18 12 L16 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                    
                    {/* Lignes de code */}
                    <path d="M10 10 L14 10" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M10 12 L12 12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M10 14 L14 14" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    
                    {/* Points décoratifs */}
                    <circle cx="9" cy="10" r="0.8" fill="white" opacity="0.8"/>
                    <circle cx="9" cy="14" r="0.8" fill="white" opacity="0.8"/>
                    
                    {/* Indicateurs de progression */}
                    <circle cx="6" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="6" cy="18" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="18" r="0.8" fill="white" opacity="0.6"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Apprendre le Code aux enfants
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "EDUCATION" pour Apprendre le Code aux enfants */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎓 EDUCATION
                  </span>
                </div>
              </div>
            </>
          ) : isApprendreAutrement ? (
            <>
              {/* Style spécial pour Apprendre Autrement - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category}
                </span>
              </div>
              
              {/* Logo Apprendre Autrement au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-purple-500/20">
                  {/* Logo Apprendre Autrement avec icône arc-en-ciel */}
                  <span className="text-6xl">🌈</span>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Apprendre Autrement
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "ÉDUCATION ADAPTÉE" pour Apprendre Autrement */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-purple-400 to-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🎓 ÉDUCATION ADAPTÉE
                  </span>
                </div>
              </div>
            </>
          ) : isHomeAssistant ? (
            <>
              {/* Style spécial pour Home Assistant - informations visibles en permanence */}
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-green-500 to-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  DOMOTIQUE
                </span>
              </div>
              
              {/* Logo Home Assistant au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-orange-500/20">
                  {/* Logo Home Assistant avec icône de maison/domotique */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#F97316" stroke="#EA580C" strokeWidth="1"/>
                    
                    {/* Icône de maison/domotique */}
                    {/* Toit de la maison */}
                    <path d="M12 4 L4 10 L4 18 L20 18 L20 10 Z" fill="white" opacity="0.95"/>
                    
                    {/* Porte */}
                    <rect x="10" y="14" width="4" height="4" rx="0.5" fill="#F97316" opacity="0.9"/>
                    
                    {/* Fenêtres */}
                    <rect x="6" y="11" width="2.5" height="2.5" rx="0.3" fill="#F97316" opacity="0.9"/>
                    <rect x="15.5" y="11" width="2.5" height="2.5" rx="0.3" fill="#F97316" opacity="0.9"/>
                    
                    {/* Signal domotique (ondes) */}
                    <path d="M18 6 Q20 6 20 8" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8"/>
                    <path d="M18 4 Q22 4 22 8" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6"/>
                    
                    {/* Points décoratifs (capteurs) */}
                    <circle cx="6" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="6" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="6" cy="18" r="0.8" fill="white" opacity="0.6"/>
                    <circle cx="18" cy="18" r="0.8" fill="white" opacity="0.6"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(100)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {(module.subtitle || module.description) && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle || (module.description?.toLowerCase().startsWith('avec home assistant') ? module.description : `Avec Home Assistant, ${module.description || 'domotisez votre habitat (maison, garage, lieu de vacances, lieu de travail, etc.) sans frais d\'installation, ni frais de logiciels puisque tout est open-source. Des centaines de codes prêts à l\'emploi sont aussi mis à disposition gratuitement.'}`)}
                  </p>
                )}
                {/* Badge "DOMOTIQUE" pour Home Assistant */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-green-400 to-teal-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🏠 DOMOTIQUE
                  </span>
                </div>
              </div>
            </>
          ) : isAdministration ? (
            <>
              {/* Style spécial pour Services de l'Administration - informations visibles en permanence */}
              {/* Particules animées pour Administration */}
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
                <div className="absolute top-32 left-1/2 w-1.5 h-1.5 bg-blue-300/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-32 right-1/4 w-1 h-1 bg-indigo-300/30 rounded-full animate-bounce"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
              
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category || 'SERVICES PUBLICS'}
                </span>
              </div>
              
              {/* Logo Services de l'Administration au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-blue-500/30 transform hover:scale-105 transition-transform duration-300">
                  {/* Icône de bâtiment administratif */}
                  <span className="text-8xl">🏛️</span>
                </div>
              </div>
              
              {/* Badge prix et nom du module en haut à droite */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  Services Administratifs
                </span>
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "SERVICES PUBLICS" pour Administration */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🏛️ SERVICES PUBLICS
                  </span>
                </div>
              </div>
            </>
          ) : isAIDetector ? (
            <>
              {/* Style spécial pour Détecteur de Contenu IA - informations visibles en permanence */}
              {/* Particules animées pour AI Detector */}
              <div className="absolute inset-0">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute top-20 right-20 w-1 h-1 bg-white/30 rounded-full animate-bounce"></div>
                <div className="absolute bottom-10 left-1/4 w-1.5 h-1.5 bg-white/25 rounded-full animate-pulse"></div>
                <div className="absolute bottom-20 right-1/3 w-1 h-1 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-white/15 rounded-full animate-pulse"></div>
                <div className="absolute top-32 left-1/2 w-1.5 h-1.5 bg-indigo-300/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-32 right-1/4 w-1 h-1 bg-purple-300/30 rounded-full animate-bounce"></div>
              </div>
              {/* Effet de vague en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent"></div>
              
              {/* Badge catégorie en haut à gauche */}
              <div className="absolute top-3 left-3 z-20">
                <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  {module.category || 'OUTILS IA'}
                </span>
              </div>
              
              {/* Logo Détecteur IA au centre */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="bg-white/95 backdrop-blur-sm rounded-full p-4 shadow-2xl border-2 border-indigo-500/20">
                  {/* Logo Détecteur IA avec icône de scanner/détection */}
                  <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none">
                    {/* Cercle de fond */}
                    <circle cx="12" cy="12" r="10" fill="#6366F1" stroke="#4F46E5" strokeWidth="1"/>
                    
                    {/* Icône de scanner/détection - œil avec scanner */}
                    {/* Cercle extérieur (œil) */}
                    <circle cx="12" cy="12" r="6" stroke="white" strokeWidth="1.5" fill="none" opacity="0.9"/>
                    
                    {/* Pupille centrale */}
                    <circle cx="12" cy="12" r="2.5" fill="white" opacity="0.95"/>
                    
                    {/* Lignes de scan (effet scanner) */}
                    <path d="M6 12 L10 12" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
                    <path d="M14 12 L18 12" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
                    <path d="M12 6 L12 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
                    <path d="M12 14 L12 18" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
                    
                    {/* Indicateurs de détection (points) */}
                    <circle cx="8" cy="8" r="0.8" fill="white" opacity="0.7"/>
                    <circle cx="16" cy="8" r="0.8" fill="white" opacity="0.7"/>
                    <circle cx="8" cy="16" r="0.8" fill="white" opacity="0.7"/>
                    <circle cx="16" cy="16" r="0.8" fill="white" opacity="0.7"/>
                  </svg>
                </div>
              </div>
              
              {/* Badge prix en haut à droite */}
              <div className="absolute top-3 right-3 z-20">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1.5 rounded-full border shadow-lg`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            
              {/* Overlay avec sous-titre en bas - visible en permanence */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20">
                {module.subtitle && (
                  <p className="text-white/90 text-sm leading-relaxed drop-shadow-lg line-clamp-2 mb-2">
                    {module.subtitle}
                  </p>
                )}
                {/* Badge "AI DETECTOR" pour Détecteur IA */}
                <div className="mt-2">
                  <span className="bg-gradient-to-r from-indigo-400 to-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    🔍 AI DETECTOR
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Style normal pour les autres modules */}
              <div className="absolute top-3 left-3">
                <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                  {module.category}
                </span>
              </div>
              <div className="absolute top-3 right-3">
                <span className={`${priceStyle} text-sm font-bold px-3 py-1 rounded-full border`}>
                  {formatPrice(effectiveModulePrice)}
                </span>
              </div>
            </>
          )}
        </div>
      </Link>

      {/* Contenu du module */}
      <div className="p-6">
        <Link href={`/card/${moduleSlug}`} prefetch={false} className="block group">
          {/* Titre du module - affiché pour tous les modules */}
          <h3 className="text-3xl sm:text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-200">
            {isLibrespeed ? "Testez votre connection" : isMeTube ? "Téléchargez Youtube sans pub" : isPdfPlus ? "Transformez vos PDF" : isPsitransfer ? "Transférez vos fichiers" : isQRCodes ? "QR Codes Dynamiques" : isStableDiffusion ? "Génération d'images par IA pour créateurs" : isComfyUI ? "Votre flux IA sur mesure" : isWhisper ? "l'IA transcrit vos fichiers en texte" : isRuinedFooocus ? "Création d'images IA, simple et précise" : isAnimagineXL ? "Génération d'anime et manga par IA" : isCogStudio ? "Générez des vidéos IA uniques" : isMeetingReports ? "Compte-rendus automatiques" : isHunyuan3D ? "Hunyuan 3D - Génération 3D par IA" : isCodeLearning ? "Apprendre le Code aux enfants" : isApprendreAutrement ? "Apprendre Autrement" : isPromptGenerator ? "Générateur de prompts" : isCvGenerator ? "Générateur de CV IA" : isHomeAssistant ? "Domotisez votre habitat" : isAdministration ? "Services de l'Administration" : isAIDetector ? "Détecteur de Contenu IA" : displayTitle}
          </h3>
          {/* Pour les modules spéciaux, afficher seulement la description si pas de sous-titre */}
          {isLibrespeed || isPsitransfer || isPdfPlus || isMeTube || isCogStudio || isComfyUI || isStableDiffusion || isRuinedFooocus || isAnimagineXL || isQRCodes || isWhisper || isIAPhoto || isIATube || isStirlingPDF || isMeetingReports || isHunyuan3D || isCodeLearning || isApprendreAutrement || isPromptGenerator || isCvGenerator || isHomeAssistant || isAdministration || isAIDetector ? (
            !module.subtitle && (
              <p className="text-gray-600 text-sm mb-4 line-clamp-3 group-hover:text-gray-700 transition-colors duration-200">
                {isComfyUI ? "ComfyUI : contrôle total sur chaque étape de la création d'image" : isAnimagineXL ? "Animagine XL : modèle SDXL super-optimisé pour la génération d'images de type anime et manga avec connaissance de 5000+ personnages" : isMeetingReports ? "Transformez automatiquement vos réunions en rapports professionnels avec l'IA" : isHunyuan3D ? "Hunyuan 3D : Générez des modèles 3D à partir d'images avec l'intelligence artificielle" : isHomeAssistant ? (module.description?.toLowerCase().startsWith('avec home assistant') ? module.description : `Avec Home Assistant, ${module.description || 'domotisez votre habitat (maison, garage, lieu de vacances, lieu de travail, etc.) sans frais d\'installation, ni frais de logiciels puisque tout est open-source. Des centaines de codes prêts à l\'emploi sont aussi mis à disposition gratuitement.'}`) : module.description}
              </p>
            )
          ) : (
            <p className="text-gray-600 text-sm mb-4 line-clamp-3 group-hover:text-gray-700 transition-colors duration-200">
              {module.subtitle || module.description}
              {!module.subtitle && !module.description?.toLowerCase().includes('sans téléchargement') && !module.description?.toLowerCase().includes('sans installation') && (
                <span className="text-gray-500"> • Sans téléchargement</span>
              )}
            </p>
          )}
        </Link>

        {/* Boutons d'action */}
        <div className="flex gap-2">
          {/* Bouton voir les détails */}
          <Link
            href={`/card/${moduleSlug}`}
            prefetch={false}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2 text-sm"
          >
            <span>Voir les détails</span>
            {/* Icône Arrow Right en CSS */}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

