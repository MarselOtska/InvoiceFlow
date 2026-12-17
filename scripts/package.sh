#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
make build
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
dotnet publish apps/api -c Release --no-restore -p:UseAppHost=false -o "$stage/api"
mkdir -p "$stage/web/dist"
cp -R apps/web/dist/assets apps/web/dist/index.html apps/web/dist/*.pdf apps/web/dist/*.png "$stage/web/dist/"
cp apps/web/fonts/*LICENSE.txt "$stage/"
cp -R docs README.md DESIGN.md "$stage/"
cp docs/quickstart.md "$stage/START-HERE.md"
out="$PWD/InvoiceFlow-preview.zip"
(cd "$stage" && zip -qr "$stage.zip" .)
mv "$stage.zip" "$out"
shasum -a 256 InvoiceFlow-preview.zip > SHA256SUMS
