#!/bin/bash
# Variables d’affichage kiosque (sourcé par ~/bin/*). Complété par ~/.config/ha-kiosk.env.
_trim() { printf '%s' "$1" | tr -d '\r'; }
export DISPLAY="$(_trim "${DISPLAY:-:0}")"
[ -z "$DISPLAY" ] && export DISPLAY=:0
export XDG_RUNTIME_DIR="$(_trim "${XDG_RUNTIME_DIR:-/run/user/$(id -u)}")"
export WAYLAND_DISPLAY="$(_trim "${WAYLAND_DISPLAY:-wayland-1}")"
[ -z "$WAYLAND_DISPLAY" ] && export WAYLAND_DISPLAY=wayland-1
if [ ! -S "${XDG_RUNTIME_DIR}/${WAYLAND_DISPLAY}" ]; then
  for wl in "${XDG_RUNTIME_DIR}"/wayland-*; do
    [ -S "$wl" ] || continue
    WAYLAND_DISPLAY="$(basename "$wl")"
    break
  done
  export WAYLAND_DISPLAY
fi
export XAUTHORITY="$(_trim "${XAUTHORITY:-${HOME}/.Xauthority}")"