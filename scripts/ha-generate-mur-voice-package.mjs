// Régénère custom_sentences + bloc script mural_ecran_vocal depuis mur-voice-pi-routes.mjs
import { writeFileSync } from 'node:fs';
import { MUR_VOICE_ROUTES, buildEcranListYaml } from './mur-voice-pi-routes.mjs';

const listValues = buildEcranListYaml();
const customSentences = `language: "fr"
lists:
  ecran:
    values:
${listValues.map((v) => `      - in: "${v.in.replace(/"/g, '\\"')}"\n        out: ${v.out}`).join('\n')}
  site_url:
    wildcard: true
intents:
  MurAfficherEcran:
    data:
      - sentences:
          - "sur le mur [affiche] {ecran}"
          - "affiche {ecran} sur le mur"
          - "mets {ecran} sur l'écran mural"
          - "mets l'écran mural sur {ecran}"
          - "sur l'écran mural [affiche] {ecran}"
  MurAfficherSiteSurMur:
    data:
      - sentences:
          - "affiche {site_url} sur le mur"
          - "sur le mur [affiche] {site_url}"
          - "sur le mur, affiche {site_url}"
          - "affiche le site {site_url} sur le mur"
          - "sur le mur le site {site_url}"
          - "mets {site_url} sur le mur"
          - "mets {site_url} sur l'écran mural"
`;

const routeLines = MUR_VOICE_ROUTES.filter((r) => !r.kind && r.path)
  .map((r) => `            '${r.code}': {'path': '${r.path}', 'id': '${r.ecran_id}'},`)
  .join('\n');

const scriptVocal = `  mural_ecran_vocal:
    alias: Mur — écran vocal (kiosque)
    description: Route un nom d'écran vers mural_naviguer_mur / YouTube / site web
    mode: queued
    icon: mdi:microphone-message
    fields:
      ecran:
        name: Écran
        required: true
        selector:
          select:
            options:
${MUR_VOICE_ROUTES.map((r) => `              - ${r.code}`).join('\n')}
      url:
        name: URL (YouTube ou site web)
        required: false
        selector:
          text:
    sequence:
      - variables:
          e: "{{ (ecran | default('') | trim | lower) | replace('-','_') }}"
          nav_path: >-
            {% set routes = {
${routeLines}
            } %}
            {% set r = routes.get(e, {}) %}
            {{ r.get('path', '') if r else '' }}
          nav_id: >-
            {% set routes = {
${routeLines}
            } %}
            {% set r = routes.get(e, {}) %}
            {{ r.get('id', '') if r else '' }}
      - choose:
          - conditions:
              - condition: template
                value_template: "{{ e == 'tableau_mural' }}"
            sequence:
              - action: script.mural_retour_accueil_lovelace
          - conditions:
              - condition: template
                value_template: "{{ e == 'youtube' }}"
            sequence:
              - action: script.mural_afficher_youtube_lovelace
                data:
                  url: "{{ url | default('', true) | trim }}"
          - conditions:
              - condition: template
                value_template: "{{ e == 'site_web' }}"
            sequence:
              - variables:
                  site_target: >-
                    {% set u = (url | default('', true) | trim) %}
                    {% set u = u if u else states('input_text.mural_site_web_url') | trim %}
                    {% if u and not (u.startswith('http://') or u.startswith('https://')) %}
                    https://{{ u }}
                    {% else %}
                    {{ u }}
                    {% endif %}
              - action: script.mural_afficher_site_web_lovelace
                data:
                  url: "{{ site_target }}"
          - conditions:
              - condition: template
                value_template: "{{ nav_path | length > 0 }}"
            sequence:
              - action: script.mural_naviguer_mur
                data:
                  path: "{{ nav_path }}"
                  ecran_id: "{{ nav_id }}"
        default:
          - action: persistent_notification.create
            data:
              title: Mur vocal
              message: "Écran « {{ ecran }} » non reconnu."
`;

const packageHeader = `# Voix Assist — tous les boutons vue /lovelace/pi
# Généré par scripts/ha-generate-mur-voice-package.mjs

intent_script:
  MurAfficherEcran:
    description: Affiche un écran sur le mur Raspberry Pi
    speech:
      text: "J'affiche {{ ecran }} sur le mur."
    action:
      - action: script.mural_ecran_vocal
        data:
          ecran: "{{ ecran }}"
  MurAfficherSiteSurMur:
    description: Affiche une URL ou un domaine sur le mur
    speech:
      text: "J'affiche {{ site_url }} sur le mur."
    action:
      - action: script.mural_ecran_vocal
        data:
          ecran: site_web
          url: "{{ site_url }}"

script:
${scriptVocal}`;

writeFileSync('docs/ha-packages/custom_sentences-fr-mur-ecran.yaml', customSentences);
writeFileSync('docs/ha-packages/kiosk-mur-voice.yaml', packageHeader);
console.log('Généré:', MUR_VOICE_ROUTES.length, 'écrans,', listValues.length, 'phrases liste');