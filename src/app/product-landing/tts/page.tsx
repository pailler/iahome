import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { TTS_CARD_URL } from '@/utils/productLandingHosts';

export default function TtsProductLandingPage() {
  return <CardSeoDrivenLanding landingKey="tts" cardUrl={TTS_CARD_URL} />;
}