import { notFound } from 'next/navigation';
import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { getProductLandingByKey, getProductLandingCardUrl } from '@/data/productLandingCatalog';
import { isSubdomainLandingKey } from '@/data/subdomainSeoManifest';

type PageProps = {
  params: Promise<{ landingKey: string }>;
};

export default async function GenericProductLandingPage({ params }: PageProps) {
  const { landingKey } = await params;
  if (!isSubdomainLandingKey(landingKey)) notFound();

  const entry = getProductLandingByKey(landingKey);
  if (!entry) notFound();

  return <CardSeoDrivenLanding landingKey={landingKey} cardUrl={getProductLandingCardUrl(entry)} />;
}
