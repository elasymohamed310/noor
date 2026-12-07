#!/usr/bin/env bash
# Replaces the default Capacitor launcher icons in the generated android/ project with Noor's.
# Run after `npx cap add android` (the android/ folder is not versioned). Needs ImageMagick.
set -euo pipefail
RES="${1:-android/app/src/main/res}"
SRC_LEGACY="public/icons/icon-512.png"
SRC_FG="public/icons/maskable-512.png"
TEAL="#0f766e"

if ! command -v convert >/dev/null 2>&1; then
  sudo apt-get update -y >/dev/null && sudo apt-get install -y imagemagick >/dev/null
fi

# density: legacy icon px, adaptive foreground px (108dp canvas)
for spec in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  IFS=: read -r d legacy fg <<<"$spec"
  dir="$RES/mipmap-$d"
  [ -d "$dir" ] || continue
  convert "$SRC_LEGACY" -resize "${legacy}x${legacy}" "$dir/ic_launcher.png"
  convert "$SRC_LEGACY" -resize "${legacy}x${legacy}" \
    \( +clone -alpha extract -fill black -colorize 100 -fill white -draw "circle $((legacy/2)),$((legacy/2)) $((legacy/2)),0" \) \
    -alpha off -compose CopyOpacity -composite "$dir/ic_launcher_round.png"
  convert "$SRC_FG" -resize "${fg}x${fg}" "$dir/ic_launcher_foreground.png"
done

mkdir -p "$RES/values"
cat > "$RES/values/ic_launcher_background.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">$TEAL</color>
</resources>
XML
echo "Noor launcher icons written to $RES"
