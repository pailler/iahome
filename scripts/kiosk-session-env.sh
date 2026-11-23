#!/bin/bash
# Variables d’affichage kiosque (sourcé par ~/bin/*). Complété par ~/.config/ha-kiosk.env.
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
export XAUTHORITY="${XAUTHORITY:-${HOME}/.Xauthority}"