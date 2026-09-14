import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

export const metadata = buildProductLandingMetadata('stablediffusion');

export default function StableDiffusionProductLandingLayout({ children }: { children: React.ReactNode }) {
  return <ProductLandingLayoutShell landingKey="stablediffusion">{children}</ProductLandingLayoutShell>;
}
