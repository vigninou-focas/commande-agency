#!/usr/bin/env bash
#
# Les images Docker figent la version de Node dans leur `FROM`, tandis que la
# CI et les postes de travail lisent le `.nvmrc`. Rien n'empêche ces deux
# déclarations de diverger : une montée de version automatique de l'image
# suffit, et l'on se retrouve à tester le code sur une version que l'on ne
# livre pas. Ce script refuse cet écart.

set -euo pipefail

cd "$(dirname "$0")/.."

attendue="$(tr -d '[:space:]' < .nvmrc)"
code=0

for fichier in api/Dockerfile web/Dockerfile; do
  while read -r version; do
    if [ "$version" != "$attendue" ]; then
      printf '%s : Node %s, alors que le .nvmrc demande %s\n' \
        "$fichier" "$version" "$attendue" >&2
      code=1
    fi
  done < <(grep -oE '^FROM node:[0-9]+' "$fichier" | cut -d: -f2)
done

if [ "$code" -eq 0 ]; then
  printf 'Les images Docker et le .nvmrc demandent tous Node %s.\n' "$attendue"
fi

exit "$code"
