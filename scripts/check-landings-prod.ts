import {
  PRODUCT_LANDING_CATALOG,
  getProductLandingOrigin,
} from '../src/data/productLandingCatalog';

const unique = [...new Map(PRODUCT_LANDING_CATALOG.map((e) => [e.host, e])).values()];

type Row = { host: string; status: number; ok: boolean; reason: string };

async function main() {
const results: Row[] = [];

for (const entry of unique) {
  const url = getProductLandingOrigin(entry);
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'IAHome-Landing-Check/1.0' },
    });
    const html = await response.text();
    const lower = html.toLowerCase();
    const denied =
      lower.includes('direct_access_denied') ||
      (lower.includes('page non trouvée') && !lower.includes('<h1'));
    const hasH1 = /<h1[\s>]/i.test(html);
    const ok =
      response.ok && hasH1 && !denied && (lower.includes('iahome') || lower.includes('ia home'));
    let reason = 'ok';
    if (!ok) {
      if (!response.ok) reason = `http ${response.status}`;
      else if (denied) reason = 'denied or encours 404';
      else if (!hasH1) reason = 'missing h1';
      else reason = 'unexpected html';
    }
    results.push({ host: entry.host, status: response.status, ok, reason });
  } catch (error) {
    results.push({
      host: entry.host,
      status: 0,
      ok: false,
      reason: error instanceof Error ? error.message.slice(0, 100) : 'fetch failed',
    });
  }
}

const bad = results.filter((r) => !r.ok);
console.log(`OK ${results.length - bad.length} / ${results.length}`);
for (const row of bad) {
  console.log(`FAIL ${row.host} ${row.status} ${row.reason}`);
}

process.exit(bad.length > 0 ? 1 : 0);
}

main();