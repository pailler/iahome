import { CardPageJsonLd } from '@/components/CardPageJsonLd';
import { buildToolCardMetadata } from '@/utils/buildToolCardSeo';

export const metadata = buildToolCardMetadata('favoris');

export default function FavorisLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CardPageJsonLd slug="favoris" />
      {children}
    </>
  );
}
