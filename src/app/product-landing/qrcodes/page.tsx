import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { QRCODES_CARD_URL } from '@/utils/productLandingHosts';

export default function QrcodesLandingPage() {
  return <CardSeoDrivenLanding landingKey="qrcodes" cardUrl={QRCODES_CARD_URL} />;
}
