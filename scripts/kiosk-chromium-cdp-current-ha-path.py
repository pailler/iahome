#!/usr/bin/env python3
"""CDP : pathname Lovelace actuel (onglet 8123)."""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 9222
    try:
        pages = json.loads(
            urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=5).read()
        )
    except (OSError, urllib.error.URLError, json.JSONDecodeError):
        print(json.dumps({"ok": False, "path": ""}))
        return 1
    for p in pages:
        if p.get("type") != "page":
            continue
        url = p.get("url") or ""
        if "8123" not in url:
            continue
        path = urllib.parse.urlparse(url).path or "/"
        print(json.dumps({"ok": True, "path": path, "url": url[:160]}))
        return 0
    print(json.dumps({"ok": False, "path": "", "url": ""}))
    return 2


if __name__ == "__main__":
    raise SystemExit(main())