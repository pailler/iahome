import { fixGradioFirefoxPseudoCss } from '@/utils/gradioFirefoxCssFix';

/**
 * Corrections mineures sur les assets CSS Gradio 6.x proxifiés (Firefox est strict).
 * Le fichier amont est identique sur :7883 — ce ne sont pas des régressions IAHome.
 */
export function sanitizeGradioProxiedCss(css: string): string {
  let out = css;

  // Typos bundle Gradio (index-*.css)
  out = out.replace(/font-family:-var\(/g, 'font-family:var(');
  out = out.replace(/color:--color-var\(/g, 'color:var(');
  out = out.replace(/var\(-([a-zA-Z])/g, 'var(--$1');
  out = out.replace(/gap:1;/g, 'gap:var(--size-1);');

  // Commentaire CSS cassé (MarkdownCode-*.css) : « /* Tables */ » tronqué
  out = out.replace(/ Tables \*\/ table/g, ' table');

  out = fixGradioFirefoxPseudoCss(out);

  return out;
}