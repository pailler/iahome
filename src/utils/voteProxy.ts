export const VOTE_EMBED_PREFIX = '/vote/embed';

export const VOTE_INTERNAL_URL =
  process.env.VOTE_INTERNAL_URL ||
  process.env.VOTE_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'http://iahome-vote:7890'
    : 'http://127.0.0.1:7890');

export function buildVoteUpstreamUrl(pathSegments: string[], search: string): string {
  const path = pathSegments.filter(Boolean).join('/');
  const base = VOTE_INTERNAL_URL.replace(/\/$/, '');
  const upstream = path ? `${base}/${path}` : `${base}/`;
  if (!search) return upstream;
  return `${upstream}${search.startsWith('?') ? search : `?${search}`}`;
}

export function rewriteVoteHtml(html: string): string {
  const root = VOTE_EMBED_PREFIX;
  const fetchPatch = `<script>(function(){var r="${root}";var f=fetch;window.fetch=function(i,n){if(typeof i==="string"&&i.indexOf("/api/")===0)i=r+i;return f.call(this,i,n);};})();</script>`;

  let out = html;
  out = out.replace(/(\s(?:src|href)=["'])\/api\//gi, `$1${root}/api/`);
  out = out.replace(/(\s(?:src|href)=["'])\/(?!\/)/gi, `$1${root}/`);
  out = out.replace(/(<meta\s+http-equiv=["']refresh["'][^>]*content=["'][^"']*url=)\/(?!\/)/gi, `$1${root}/`);

  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1><base href="${root}/">${fetchPatch}`);
  } else {
    out = fetchPatch + out;
  }
  return out;
}

export function rewriteVotePayload(payload: string): string {
  const root = VOTE_EMBED_PREFIX;
  let out = payload;
  out = out.replace(/(["'])\/api\//g, `$1${root}/api/`);
  out = out.replace(/(["'])\/(results\.html|vote\.html|admin\.html)/g, `$1${root}/$2`);
  return out;
}
