#!/bin/sh
# Exécuté au démarrage du conteneur nginx : écrit config.js à partir de API_URL.
set -eu

FICHIER=/usr/share/nginx/html/config.js

if [ -n "${API_URL:-}" ]; then
  case "$API_URL" in
    http://*|https://*) ;;
    *) echo "[config] API_URL doit commencer par http:// ou https://" >&2; exit 1 ;;
  esac
  echo "$API_URL" | grep -q "[\"'\\\\<>]" && { echo "[config] API_URL contient un caractère interdit" >&2; exit 1; }
  printf "window.__CONFIG__ = { apiUrl: '%s' };\n" "$API_URL" > "$FICHIER"
  echo "[config] API_URL = $API_URL"
else
  echo "[config] API_URL absente : config.js par défaut conservé" >&2
fi
