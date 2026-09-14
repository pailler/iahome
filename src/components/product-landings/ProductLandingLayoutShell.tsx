import { JsonLd } from '@/components/JsonLd';
import type { SubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { getProductLandingJsonLd } from '@/utils/buildProductLandingSeo';

type Props = {
  landingKey: SubdomainLandingKey;
  children: React.ReactNode;
};

/** Enveloppe JSON-LD homogène pour les landings *.iahome.fr. */
export function ProductLandingLayoutShell({ landingKey, children }: Props) {
  return (
    <>
      <JsonLd data={getProductLandingJsonLd(landingKey)} />
      {children}
    </>
  );
}
