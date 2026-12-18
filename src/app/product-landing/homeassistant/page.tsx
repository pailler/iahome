import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { HOMEASSISTANT_CARD_URL } from '@/utils/productLandingHosts';

export default function HomeAssistantLandingPage() {
  return <CardSeoDrivenLanding landingKey="homeassistant" cardUrl={HOMEASSISTANT_CARD_URL} />;
}
