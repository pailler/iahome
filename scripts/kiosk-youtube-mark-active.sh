#!/bin/bash
# Marqueurs lecture YouTube : rotation horaire, RAM guard, ensure-ha-url ne coupent pas.
set -uo pipefail
url="${1:-}"
[ -n "$url" ] || exit 1
HOME_DIR="${HOME:-/home/rasp5}"
printf '%s\n' "$url" >"${HOME_DIR}/.kiosk-external-active"
printf '%s\n' "$url" >"${HOME_DIR}/.kiosk-youtube-active"
date +%s >"${HOME_DIR}/.kiosk-youtube-since" 2>/dev/null || true
exit 0