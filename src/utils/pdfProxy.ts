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
  const apiPatch = `<script>(function(){var r="${root}";var f=fetch;window.fetch=function(i,n){if(typeof i==="string"&&i.indexOf("/api/")===0)i=r+i;return f.call(this,i,n);};var o=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){if(typeof u==="string"&&u.indexOf("/api/")===0)u=r+u;return o.apply(this,arguments);};window.STIRLING_PDF_API_BASE_URL=r+"/";})();</script>`;
  let out = html;
  out = out.replace(/<base\s+href="[^"]*"\s*\/?>/gi, '');
  out = out.replace(/(["'])\/(api|js|css|assets|static)\//gi, `$1${root}/$2/`);
  out = out.replace(/(src|href)="\/([^"]+)"/gi, `$1="${root}/$2"`);
  out = out.replace(/window\.STIRLING_PDF_API_BASE_URL\s*=\s*['"][^'"]*['"]/gi, `window.STIRLING_PDF_API_BASE_URL="${root}/"`);
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1><base href="${root}/">${apiPatch}`);
  } else {
    out = `<base href="${root}/">${apiPatch}` + out;
  }
  return out;
}
