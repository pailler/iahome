import type { Metadata } from 'next';

const baseUrl = 'https://iahome.fr';

export const metadata: Metadata = {
  title: 'Aide aux débutants — dépannage et conseils pour particuliers | IAHome',
  description:
    'Aide informatique pour particuliers : formulaire guidé, visio, téléphone ou domicile. Proposition de rendez-vous et tarif indicatif par e-mail.',
  alternates: { canonical: `${baseUrl}/aide-aux-debutants` },
};

export default function AideAuxDebutantsLayout({ children }: { children: React.ReactNode }) {
  return children;
}