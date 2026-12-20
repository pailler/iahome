export const PDF_EMBED_PREFIX = '/pdf/embed';

export const PDF_INTERNAL_URL =
  process.env.PDF_INTERNAL_URL ||
  process.env.PDF_URL ||
  'http://stirling-pdf-iahome:8080';

export function buildPdfUpstreamUrl(pathSegments: string[], search: string): string {
  const path = pathSegments.filter(Boolean).join('/');
  const base = PDF_INTERNAL_URL.replace(/\/$/, '');
  const upstream = path ? `${base}/${path}` : `${base}/`;
  if (!search) return upstream;
  return `${upstream}${search.startsWith('?') ? search : `?${search}`}`;
}

export function rewritePdfHtml(html: string): string {
  const root = PDF_EMBED_PREFIX;
  let out = html;
  out = out.replace(/<base\s+href="[^"]*"\s*\/?>/gi, '');
  out = out.replace(/(["'])\/(api|js|css|assets|static)\//gi, `$1${root}/$2/`);
  out = out.replace(/(src|href)="\/([^"]+)"/gi, `$1="${root}/$2"`);
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1><base href="${root}/">`);
  } else {
    out = `<base href="${root}/">` + out;
  }
  return out;
}
