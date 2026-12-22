import { notFound } from 'next/navigation';
import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { isSubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ landingKey: string }>;
};

export async function generateMetadata({ params }: LayoutProps) {
  const { landingKey } = await params;
  if (!isSubdomainLandingKey(landingKey)) return {};
  return buildProductLandingMetadata(landingKey);
}

export default async function GenericProductLandingLayout({ children, params }: LayoutProps) {
  const { landingKey } = await params;
  if (!isSubdomainLandingKey(landingKey)) notFound();

  return <ProductLandingLayoutShell landingKey={landingKey}>{children}</ProductLandingLayoutShell>;
}
