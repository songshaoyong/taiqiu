#!/usr/bin/env bash
# Safe macOS Finder recovery after HTML/WebGL Quick Look hangs.
# Does NOT rebuild Launch Services, strip Desktop xattrs, or delete Finder preferences.

set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "This recovery script only runs on macOS. Current OS: $(uname -s)"
  exit 1
fi

echo "== Finder diagnostic =="
echo "User: $(id -un)"
echo "Desktop: $HOME/Desktop"
if [[ -L "$HOME/Desktop" ]]; then
  echo "Desktop is a symlink -> $(readlink "$HOME/Desktop")"
fi
if [[ -d "$HOME/Library/Mobile Documents/com~apple~CloudDocs/Desktop" ]]; then
  echo "iCloud Desktop folder exists (Desktop & Documents sync may be on)."
fi

echo
echo "== Recent Finder crash reports =="
shopt -s nullglob
reports=(
  "$HOME/Library/Logs/DiagnosticReports"/Finder*.ips
  "$HOME/Library/Logs/DiagnosticReports"/Finder*.crash
  /Library/Logs/DiagnosticReports/Finder*.ips
  /Library/Logs/DiagnosticReports/Finder*.crash
)
if ((${#reports[@]} == 0)); then
  echo "No Finder .ips/.crash files found."
else
  ls -lt "${reports[@]}" | head -n 8
  echo
  echo "Latest report excerpt:"
  head -n 40 "${reports[0]}" || true
fi

echo
echo "== Safe recovery (Quick Look + preview pane) =="
# HTML/WebGL previews are rendered by Quick Look, not by restarting Finder.
qlmanage -r >/dev/null 2>&1 || true
qlmanage -r cache >/dev/null 2>&1 || true
killall -q QuickLookUIService com.apple.quicklook.QuickLookUIService QuickLookSatellite 2>/dev/null || true

defaults write com.apple.finder ShowPreviewPane -bool false
defaults write com.apple.finder PreviewPaneWidth -int 0
# List view avoids icon/gallery thumbnail generation for HTML files.
defaults write com.apple.finder FXPreferredViewStyle -string "Nlsv"

echo "Restarting Finder once..."
killall Finder 2>/dev/null || true
open -a Finder

echo
echo "Done."
echo "Do not run: lsregister -kill, xattr -rc ~/Desktop, rm Finder plists, sudo mdutil -E /"
echo "Those commands can make Finder hang again, especially with iCloud Desktop."
