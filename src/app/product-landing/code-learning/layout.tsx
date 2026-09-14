import { ProductLandingLayoutShell } from '@/components/product-landings/ProductLandingLayoutShell';
import { buildProductLandingMetadata } from '@/utils/buildProductLandingSeo';

export const metadata = buildProductLandingMetadata('code-learning');

export default function CodeLearningProductLandingLayout({ children }: { children: React.ReactNode }) {
  return <ProductLandingLayoutShell landingKey="code-learning">{children}</ProductLandingLayoutShell>;
}
