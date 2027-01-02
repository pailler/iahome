/**
 * Firefox refuse les listes de sélecteurs mélangeant ::-webkit-* et ::-moz-* dans une même règle
 * (Gradio / Svelte, composants Slider). La règle entière est ignorée → avertissement console.
 * On duplique le bloc de déclarations pour chaque sélecteur.
 */
export function fixGradioFirefoxPseudoCss(css: string): string {
  const re =
    /input\[type=range\]\[disabled\][^,{]*(?:,input\[type=range\]\[disabled\][^,{]*)+\{[^}]+\}/g;
  return css.replace(re, (rule) => {
    const open = rule.indexOf('{');
    if (open < 0) return rule;
    const selectorPart = rule.slice(0, open);
    if (!selectorPart.includes('::-webkit-') && !selectorPart.includes('::-moz-')) {
      return rule;
    }
    const decl = rule.slice(open);
    return selectorPart
      .split(',')
      .map((sel) => sel.trim())
      .filter((sel) => sel && !sel.includes('::-ms-thumb'))
      .map((sel) => `${sel}${decl}`)
      .join('');
  });
}