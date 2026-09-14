import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

export const metadata = buildProductLandingMetadata('tts');

export default function TtsProductLandingLayout({ children }: { children: React.ReactNode }) {
  return <ProductLandingLayoutShell landingKey="tts">{children}</ProductLandingLayoutShell>;
}
