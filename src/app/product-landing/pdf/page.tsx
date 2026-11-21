import CardSeoDrivenLanding from '@/components/product-landings/CardSeoDrivenLanding';
import { PDF_CARD_URL } from '@/utils/productLandingHosts';

export default function PdfProductLandingPage() {
  return <CardSeoDrivenLanding landingKey="pdf" cardUrl={PDF_CARD_URL} />;
}