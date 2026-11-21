import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { BIREFNET_CARD_URL } from '@/utils/productLandingHosts';

export default function BirefnetProductLandingPage() {
  return <CardSeoDrivenLanding landingKey="birefnet" cardUrl={BIREFNET_CARD_URL} />;
}