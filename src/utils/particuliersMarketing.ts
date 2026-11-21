/** Contenu vitrine et formulaire — aide aux particuliers (/aide-aux-debutants). */

export const PARTICULIERS_HERO_IMAGE = '/images/particuliers/aide-informatique-particuliers.jpg';

export const PARTICULIERS_DEVICES = [
  { id: 'pc', label: 'Ordinateur (Windows / Mac)' },
  { id: 'smartphone', label: 'Smartphone ou tablette' },
  { id: 'box', label: 'Box internet / Wi-Fi' },
  { id: 'peripherique', label: 'Peripherique (imprimante, webcam…)' },
  { id: 'autre', label: 'Autre appareil' },
] as const;

export const PARTICULIERS_BLOCKAGE_TYPES = [
  { id: 'lenteur', label: 'Lenteur, plantages, messages d erreur' },
  { id: 'mails', label: 'E-mails, messagerie, pieces jointes' },
  { id: 'internet', label: 'Internet, Wi-Fi, connexion' },
  { id: 'securite', label: 'Securite, arnaques, mots de passe' },
  { id: 'logiciel', label: 'Installation ou utilisation d un logiciel' },
  { id: 'fichiers', label: 'Fichiers, photos, sauvegardes' },
  { id: 'admin', label: 'Achat en ligne, administratif en ligne' },
  { id: 'apprendre', label: 'Apprendre a utiliser un appareil ou un site' },
  { id: 'autre', label: 'Autre blocage' },
] as const;

export const PARTICULIERS_URGENCY_LEVELS = [
  { id: 'normal', label: 'Pas urgent — dans la semaine' },
  { id: '48h', label: 'Assez urgent — sous 48 h' },
  { id: 'bloque', label: 'Bloque — je ne peux plus travailler / communiquer' },
] as const;

export const PARTICULIERS_AIDE_CHANNELS = [
  { id: 'visio', label: 'Visio', duration: '45 min', priceLabel: 'dès 49 €', description: 'Partage d ecran et guidage pas a pas' },
  { id: 'telephone', label: 'Telephone', duration: '30 a 45 min', priceLabel: 'dès 35 €', description: 'Conseil vocal pour debloquer ou securiser' },
  { id: 'domicile', label: 'Domicile', duration: '1 h', priceLabel: 'dès 79 €', description: 'Intervention logicielle a domicile' },
] as const;

export const PARTICULIERS_WHAT_WE_DO = {
  helps: [
    'Logiciel, configuration, lenteurs, mails, securite',
    'Guidage visio, telephone ou domicile (logiciel)',
    'Conseil pour choisir un reparateur ou sauvegarder',
  ],
  excludes: [
    'Panne materielle (ecran, alimentation, carte mere…)',
    'Appareil qui ne s allume plus, odeur ou bruit anormal',
    'Liquide renverse, chute, reparation en atelier',
  ],
} as const;
