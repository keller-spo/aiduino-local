#!/bin/bash
# AI.duino Plus - Builds everything for a release (Linux: bash, node, zip, makensis). Apache License 2.0
#   tools/release/build.sh FOLDER
set -e
here=$(cd "$(dirname "$0")" && pwd); root=$here/../..; out=$(mkdir -p "$1" && cd "$1" && pwd)
version=$(node -p "require('$root/aiduino/extension/package.json').version")
rm -f "$root"/installer/*.vsix; "$here/pack-extension.sh" "$root/installer"
files=$(mktemp -d)/files; mkdir -p "$files"
cp -r "$root/installer/." "$files/"; rm -rf "$files/look/test"; cp "$root/LICENSE" "$root/NOTICE" "$files/"
(cd "$here" && makensis -V2 -DVERSION="$version" -DFILES="$files" -DOUT="$out/AI.duino-Plus-Setup-$version.exe" setup.nsi)
rm -f "$out/AI.duino-Plus-$version.zip"; mv "$files" "$(dirname "$files")/AI.duino Plus"; (cd "$(dirname "$files")" && zip -qrX "$out/AI.duino-Plus-$version.zip" "AI.duino Plus")
cp "$root/installer/aiduino-plus-$version.vsix" "$out/"
(cd "$out" && sha256sum "AI.duino-Plus-Setup-$version.exe" "AI.duino-Plus-$version.zip" "aiduino-plus-$version.vsix" > SHA256SUMS.txt; ls -la)
