#!/bin/bash
# AI.duino Plus - Packs the extension: a .vsix is a zip with the folder "extension". Apache License 2.0
#   tools/release/pack-extension.sh FOLDER
set -e
here=$(cd "$(dirname "$0")" && pwd); from=$here/../../aiduino/extension; to=$(mkdir -p "$1" && cd "$1" && pwd)
version=$(node -p "require('$from/package.json').version"); about=$(node -p "require('$from/package.json').description")
work=$(mktemp -d); mkdir "$work/extension"; cp -r "$from/." "$work/extension/"
rm -rf "$work/extension/test" "$work/extension/node_modules" "$work/extension/themes/build-themes.js"
sed "s|{{version}}|$version|; s|{{description}}|$about|" "$here/extension.vsixmanifest" > "$work/extension.vsixmanifest"
cp "$here/content-types.xml" "$work/[Content_Types].xml"
file=$to/aiduino-plus-$version.vsix; rm -f "$file"; (cd "$work" && zip -qrX "$file" '[Content_Types].xml' extension.vsixmanifest extension); rm -rf "$work"
echo "$file"
