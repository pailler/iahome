# -*- coding: utf-8 -*-
"""Regénère le tableau « Sous-domaines iahome.fr » depuis cloudflare-active-config.yml."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
YAML_PATH = ROOT / "cloudflare-active-config.yml"
GUIDE_PATH = Path(__file__).parent / "GUIDE-ARCHITECTURE-NUMERIQUE.md"

MARKER_START = "<!-- TUNNEL-TABLE-AUTO:START -->"
MARKER_END = "<!-- TUNNEL-TABLE-AUTO:END -->"


def parse_ingress(path: Path) -> list[tuple[str, str]]:
    text = path.read_text(encoding="utf-8")
    blocks = re.split(r"\n\s*-\s*hostname:\s*", text)
    rows: list[tuple[str, str]] = []
    for block in blocks[1:]:
        host_m = re.match(r"(\S+)\s*\n", block)
        svc_m = re.search(r"service:\s*(\S+)", block)
        if not host_m or not svc_m:
            continue
        hostname = host_m.group(1).strip()
        service = svc_m.group(1).strip()
        if service == "http_status:404":
            continue
        rows.append((hostname, service))
    return rows


def build_table(rows: list[tuple[str, str]]) -> str:
    lines = [
        MARKER_START,
        "",
        "> **Ce tableau** : Généré automatiquement depuis `cloudflare-active-config.yml` (mise à jour 2026).",
        "",
        "| Hostname public | Origine (service tunnel) |",
        "|-----------------|---------------------------|",
    ]
    for host, svc in rows:
        lines.append(f"| `{host}` | `{svc}` |")
    lines.extend(["", MARKER_END, ""])
    return "\n".join(lines)


def main() -> None:
    rows = parse_ingress(YAML_PATH)
    table = build_table(rows)
    guide = GUIDE_PATH.read_text(encoding="utf-8")

    pattern = re.compile(
        re.escape(MARKER_START) + r".*?" + re.escape(MARKER_END),
        re.DOTALL,
    )
    if pattern.search(guide):
        guide = pattern.sub(table.strip(), guide)
    else:
        # Insérer après le paragraphe Source : cloudflare-active-config.yml
        anchor = "Source : `cloudflare-active-config.yml`"
        idx = guide.find(anchor)
        if idx == -1:
            raise SystemExit("Ancre introuvable dans le guide.")
        insert_at = guide.find("\n", idx) + 1
        guide = guide[:insert_at] + "\n" + table + "\n" + guide[insert_at:]

    GUIDE_PATH.write_text(guide, encoding="utf-8")
    print(f"OK: {len(rows)} routes -> {GUIDE_PATH.name}")


if __name__ == "__main__":
    main()
