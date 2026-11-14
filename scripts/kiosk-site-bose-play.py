#!/usr/bin/env python3
"""Flux audio/vidéo d'une page web → Chromecast Bose (comme YouTube)."""
from __future__ import annotations

import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
YT_BOSE = os.path.join(SCRIPT_DIR, "kiosk-youtube-bose-play.py")
YT_AUDIO = os.path.join(SCRIPT_DIR, "kiosk-youtube-audio-url.py")
YTDLP = os.environ.get("KIOSK_YT_DLP", os.path.expanduser("~/bin/yt-dlp"))
HA_TOKEN_PATH = os.path.expanduser("~/.config/ha-api-token")
HA_ENV_PATH = os.path.expanduser("~/.config/ha-kiosk.env")
DEFAULT_ENTITY = "media_player.musique_bose_2"
FETCH_TIMEOUT = int(os.environ.get("KIOSK_SITE_FETCH_TIMEOUT", "25"))


def _load_ha_url() -> str:
    url = (os.environ.get("HA_URL") or os.environ.get("KIOSK_HA_URL") or "").strip()
    if url:
        return url.rstrip("/")
    if os.path.isfile(HA_ENV_PATH):
        with open(HA_ENV_PATH, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line.startswith("HA_URL="):
                    return line.split("=", 1)[1].strip().rstrip("/")
    return "http://192.168.1.51:8123"


def _ha_token() -> str:
    if os.path.isfile(HA_TOKEN_PATH):
        return open(HA_TOKEN_PATH, encoding="utf-8").read().strip()
    return (os.environ.get("HA_API_TOKEN") or "").strip()


def _video_id(raw: str) -> str:
    raw = (raw or "").strip()
    if re.fullmatch(r"[\w-]{6,}", raw):
        return raw
    m = re.search(r"[?&]v=([\w-]{6,})", raw)
    if m:
        return m.group(1)
    m = re.search(r"youtu\.be/([\w-]{6,})", raw)
    if m:
        return m.group(1)
    return ""


def _direct_media(url: str) -> str:
    u = url.split("?", 1)[0].lower()
    if re.search(r"\.(mp3|m4a|aac|ogg|wav|flac|mp4|webm|m3u8)(\?|$)", u):
        return url
    return ""


def _yt_dlp_stream(page_url: str) -> dict:
    if not os.path.isfile(YTDLP):
        return {"ok": False, "error": "yt_dlp_missing"}
    argv = [
        YTDLP,
        "-f",
        "ba/bestaudio/best",
        "-g",
        "--no-playlist",
        "--no-warnings",
        page_url,
    ]
    try:
        out = subprocess.check_output(argv, text=True, timeout=120, stderr=subprocess.STDOUT).strip()
        stream = out.splitlines()[0].strip() if out else ""
        if stream.startswith("http"):
            return {"ok": True, "stream_url": stream, "via": "yt_dlp"}
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, OSError):
        pass
    return {"ok": False, "error": "yt_dlp_no_stream"}


def _scrape_page_stream(page_url: str) -> dict:
    req = urllib.request.Request(
        page_url,
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 Chromium/120 Kiosk"},
    )
    try:
        with urllib.request.urlopen(req, timeout=FETCH_TIMEOUT) as resp:
            body = resp.read(1_500_000).decode("utf-8", errors="replace")
    except (urllib.error.URLError, OSError, TimeoutError) as e:
        return {"ok": False, "error": "fetch_failed", "detail": str(e)}

    patterns = (
        r'data-source=["\']([^"\']+)["\']',
        r'data-src=["\']([^"\']+\.(?:mp4|m3u8)[^"\']*)["\']',
        r'"(https?://[^"]+\.(?:mp4|m3u8)(?:\?[^"]*)?)"',
        r"'(https?://[^']+\.(?:mp4|m3u8)(?:\?[^']*)?)'",
    )
    for pat in patterns:
        m = re.search(pat, body, re.I)
        if not m:
            continue
        stream = html.unescape(m.group(1).replace("&amp;", "&"))
        if stream.startswith("http"):
            return {"ok": True, "stream_url": stream, "via": "html_scrape"}

    return {"ok": False, "error": "no_stream_in_page"}


def resolve_stream(page_url: str) -> dict:
    page_url = (page_url or "").strip()
    if not page_url.startswith(("http://", "https://")):
        return {"ok": False, "error": "invalid_url"}

    direct = _direct_media(page_url)
    if direct:
        return {"ok": True, "stream_url": direct, "via": "direct"}

    vid = _video_id(page_url)
    if len(vid) >= 6 and os.path.isfile(YT_AUDIO):
        try:
            out = subprocess.check_output(
                ["python3", YT_AUDIO, vid],
                text=True,
                timeout=130,
            ).strip()
            data = json.loads(out)
            if data.get("ok") and data.get("stream_url"):
                data["via"] = "youtube"
                return data
        except (subprocess.CalledProcessError, json.JSONDecodeError, OSError):
            pass

    for try_url in (page_url, page_url.rstrip("/") + "/embed"):
        scraped = _scrape_page_stream(try_url)
        if scraped.get("ok"):
            return scraped

    ytdlp = _yt_dlp_stream(page_url)
    if ytdlp.get("ok"):
        return ytdlp

    return {"ok": False, "error": "stream_unresolved", "page_url": page_url}


def _ha_service(ha_url: str, token: str, domain: str, service: str, payload: dict) -> dict:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{ha_url}/api/services/{domain}/{service}",
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            return {"ok": True, "status": resp.status}
    except urllib.error.HTTPError as e:
        return {"ok": False, "error": f"ha_http_{e.code}", "detail": e.read().decode()[:300]}
    except urllib.error.URLError as e:
        return {"ok": False, "error": "ha_unreachable", "detail": str(e.reason)}


def _entity_state(ha_url: str, token: str, entity_id: str) -> str:
    req = urllib.request.Request(
        f"{ha_url}/api/states/{urllib.parse.quote(entity_id, safe='')}",
        headers={"Authorization": f"Bearer {token}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return str(data.get("state", ""))
    except (urllib.error.URLError, json.JSONDecodeError, KeyError):
        return ""


def _content_type(stream_url: str) -> str:
    low = stream_url.lower()
    if ".m3u8" in low:
        return "application/vnd.apple.mpegurl"
    if ".mp4" in low or ".webm" in low:
        return "video/mp4"
    if ".mp3" in low or ".m4a" in low:
        return "music"
    return "music"


def play_site_on_bose(
    page_url: str,
    entity_id: str = DEFAULT_ENTITY,
    volume_percent: int = 55,
) -> dict:
    stream = resolve_stream(page_url)
    if not stream.get("ok"):
        return {"ok": False, "error": "stream_unavailable", "detail": stream}

    stream_url = stream["stream_url"]
    token = _ha_token()
    if not token:
        return {"ok": False, "error": "ha_token_missing"}

    ha_url = _load_ha_url()
    volume = max(0.0, min(1.0, volume_percent / 100.0))
    media_type = _content_type(stream_url)

    steps: tuple[tuple[str, str, dict], ...] = (
        ("media_player", "turn_on", {"entity_id": entity_id}),
        (
            "media_player",
            "volume_set",
            {"entity_id": entity_id, "volume_level": round(volume, 2)},
        ),
        (
            "media_player",
            "volume_mute",
            {"entity_id": entity_id, "is_volume_muted": False},
        ),
        (
            "media_player",
            "play_media",
            {
                "entity_id": entity_id,
                "media_content_type": media_type,
                "media_content_id": stream_url,
            },
        ),
    )
    for domain, service, payload in steps:
        step = _ha_service(ha_url, token, domain, service, payload)
        if not step.get("ok"):
            return {"ok": False, "error": f"{domain}.{service}_failed", "detail": step, "stream": stream}

    state = ""
    for _ in range(12):
        time.sleep(1.5)
        state = _entity_state(ha_url, token, entity_id)
        if state == "playing":
            break
    if state != "playing":
        _ha_service(ha_url, token, "media_player", "media_play", {"entity_id": entity_id})
        time.sleep(2)
        state = _entity_state(ha_url, token, entity_id)

    return {
        "ok": state == "playing",
        "entity_id": entity_id,
        "player_state": state,
        "stream_url": stream_url[:120],
        "via": stream.get("via"),
        "page_url": page_url,
    }


def main() -> None:
    raw = sys.stdin.read().strip()
    try:
        data = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        data = {"target_url": raw}
    page = (
        data.get("target_url")
        or data.get("url")
        or data.get("page_url")
        or ""
    ).strip()
    entity = (data.get("entity_id") or DEFAULT_ENTITY).strip()
    vol = int(data.get("volume_percent", data.get("volume", 55)))
    result = play_site_on_bose(page, entity, vol)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()