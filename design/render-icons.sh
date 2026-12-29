#!/bin/sh
# Renders design/app-icon.svg for the phone's home screen (full bleed: the system rounds it) and the browser tab
# (corners already rounded), with headless Chrome and sips (macOS). Run it after changing the SVG.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
work=$(mktemp -d)

cp "$root/design/app-icon.svg" "$work/icon.svg"
printf '<html><body style="margin:0"><img src="icon.svg" width="1024" height="1024"></body></html>' >"$work/icon.html"
"$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --user-data-dir="$work/profile" \
  --window-size=1024,1024 --screenshot="$work/icon.png" "file://$work/icon.html" 2>/dev/null
sips -z 180 180 "$work/icon.png" --out "$root/public/apple-touch-icon.png" >/dev/null
sips -z 192 192 "$work/icon.png" --out "$root/public/icon-192.png" >/dev/null
sips -z 512 512 "$work/icon.png" --out "$root/public/icon-512.png" >/dev/null
sed 's/<rect width="1024" height="1024" \/><\/clip/<rect width="1024" height="1024" rx="224" \/><\/clip/' "$root/design/app-icon.svg" >"$root/public/favicon.svg"
rm -r "$work"
