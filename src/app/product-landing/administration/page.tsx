import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { ADMINISTRATION_CARD_URL } from '@/utils/productLandingHosts';

export default function AdministrationProductLandingPage() {
  return <CardSeoDrivenLanding landingKey="administration" cardUrl={ADMINISTRATION_CARD_URL} />;
}