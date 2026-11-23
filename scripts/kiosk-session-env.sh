#!/bin/bash
# Variables d’affichage kiosque (sourcé par ~/bin/*). Complété par ~/.config/ha-kiosk.env.
_trim() { printf '%s' "$1" | tr -d '\r'; }
export DISPLAY="$(_trim "${DISPLAY:-:0}")"
[ -z "$DISPLAY" ] && export DISPLAY=:0
export WAYLAND_DISPLAY="$(_trim "${WAYLAND_DISPLAY:-wayland-1}")"
[ -z "$WAYLAND_DISPLAY" ] && export WAYLAND_DISPLAY=wayland-1
export XDG_RUNTIME_DIR="$(_trim "${XDG_RUNTIME_DIR:-/run/user/$(id -u)}")"
export XAUTHORITY="$(_trim "${XAUTHORITY:-${HOME}/.Xauthority}")"