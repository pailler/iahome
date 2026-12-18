/** Préfixe public : app Home Assistant sous iahome.fr/homeassistant/embed → :8123. */
export const HOMEASSISTANT_EMBED_PREFIX = '/homeassistant/embed';

export const HOMEASSISTANT_INTERNAL_URL =
  process.env.HOMEASSISTANT_INTERNAL_URL || 'http://host.docker.internal:8123';

const SKIP_SCHEME_RE = /^(?:https?:|\/\/|\/|#|mailto:|tel:|data:|blob:|javascript:)/i;

/**
 * Réécrit les URLs relatives (styles.css, app.js, manuel-home-assistant.pdf, …)
 * vers /homeassistant/embed/... sans ajouter de <base> qui casserait les ancres #...
 */
export function rewriteHomeAssistantHtml(html: string): string {
  const prefix = HOMEASSISTANT_EMBED_PREFIX;
  return html.replace(
    /(\b(?:href|src|action)\s*=\s*)(["'])([^"']+)\2/gi,
    (match, attr: string, quote: string, value: string) => {
      const trimmed = value.trim();
      if (!trimmed || SKIP_SCHEME_RE.test(trimmed)) {
        return match;
      }
      const clean = trimmed.replace(/^\.\//, '');
      return `${attr}${quote}${prefix}/${clean}${quote}`;
    }
  );
}

/**
 * Réécrit les chemins relatifs utilisés par app.js (codes-cartes.json, screenshots/...).
 */
export function rewriteHomeAssistantJs(js: string): string {
  const prefix = HOMEASSISTANT_EMBED_PREFIX;
  let out = js;
  out = out.replace(
    /(fetch\(\s*['"])(?!\/)(?:\.\/)?(codes-cartes\.json['"])/g,
    `$1${prefix}/$2`
  );
  out = out.replace(
    /(['"`])(?!\/)(?:\.\/)?(screenshots\/)/g,
    `$1${prefix}/$2`
  );
  return out;
}
