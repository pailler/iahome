import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

export const metadata = buildProductLandingMetadata('psitransfer');

export default function PsiTransferProductLandingLayout({ children }: { children: React.ReactNode }) {
  return <ProductLandingLayoutShell landingKey="psitransfer">{children}</ProductLandingLayoutShell>;
}
