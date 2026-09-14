import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

export const metadata = buildProductLandingMetadata('photobooth');

export default function PhotoboothProductLandingLayout({ children }: { children: React.ReactNode }) {
  return <ProductLandingLayoutShell landingKey="photobooth">{children}</ProductLandingLayoutShell>;
}
