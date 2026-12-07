#!/usr/bin/env bash
# ============================================================================
# Gibol (id.kasstudio.gibol) — Signed iOS Archive (.xcarchive) & IPA Builder
# Uses Apple Team ID + App Store Connect API Key (`-allowProvisioningUpdates`)
# from gitignored `.env.release` to archive, verify `PrivacyInfo.xcprivacy`,
# export a signed `App.ipa`, and optionally upload (`--upload`) via `altool`.
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

if [[ -z "${DEVELOPER_DIR:-}" && -d "/Applications/Xcode.app/Contents/Developer" ]]; then
  export DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer"
fi

load_env_file() {
  local env_path="$1"
  [[ -f "$env_path" ]] || return 0
  local raw line key val
  while IFS= read -r raw || [[ -n "$raw" ]]; do
    line="${raw%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    val="${line#*=}"
    key="${key#"${key%%[![:space:]]*}"}"
    key="${key%"${key##*[![:space:]]}"}"
    if [[ ( "$val" == \"*\" && "$val" == *\" ) || ( "$val" == \'*\' && "$val" == *\' ) ]]; then
      if [[ "${#val}" -ge 2 ]]; then
        val="${val:1:${#val}-2}"
      fi
    fi
    if [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ && -z "${!key:-}" ]]; then
      export "$key=$val"
    fi
  done < "$env_path"
}

load_env_file "$ROOT_DIR/.env.release"

DRY_RUN=0
UPLOAD_ASC=0
SKIP_SYNC=0
EXPORT_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --upload) UPLOAD_ASC=1 ;;
    --skip-sync) SKIP_SYNC=1 ;;
    --export-only) EXPORT_ONLY=1 ;;
  esac
done

PKG_VERSION="$(node -p "require('./package.json').version")"
APP_VERSION="${APP_VERSION:-$PKG_VERSION}"
BUILD_NUMBER="${BUILD_NUMBER:-4}"
APPLE_TEAM_ID="${APPLE_TEAM_ID:-BD259VM9YH}"
IOS_EXPORT_METHOD="${IOS_EXPORT_METHOD:-app-store-connect}"
IOS_BUNDLE_ID="id.kasstudio.gibol"

OUT_DIR="$ROOT_DIR/release-out/ios"
ARCHIVE_PATH="$OUT_DIR/Gibol-v${APP_VERSION}-b${BUILD_NUMBER}.xcarchive"
IPA_DIR="$OUT_DIR/ipa-v${APP_VERSION}-b${BUILD_NUMBER}"
EXPORT_PLIST="$ROOT_DIR/ios/ExportOptions.local.plist"

ASC_AUTH_ARGS=()
if [[ -n "${ASC_API_KEY_ID:-}" && -n "${ASC_API_ISSUER_ID:-}" && -n "${ASC_API_KEY_PATH:-}" && -f "${ASC_API_KEY_PATH}" ]]; then
  ASC_AUTH_ARGS=(
    "-authenticationKeyPath" "${ASC_API_KEY_PATH}"
    "-authenticationKeyID" "${ASC_API_KEY_ID}"
    "-authenticationKeyIssuerID" "${ASC_API_ISSUER_ID}"
  )
fi

render_export_plist() {
  sed \
    -e "s/__APPLE_TEAM_ID__/${APPLE_TEAM_ID}/g" \
    -e "s/__IOS_EXPORT_METHOD__/${IOS_EXPORT_METHOD}/g" \
    "$ROOT_DIR/ios/ExportOptions.plist.example" > "$EXPORT_PLIST"
  /usr/libexec/PlistBuddy -c "Set :uploadSymbols false" "$EXPORT_PLIST"
  /usr/bin/plutil -lint "$EXPORT_PLIST" >/dev/null
}

if [[ "$DRY_RUN" -eq 1 ]]; then
  render_export_plist
  rm -f "$EXPORT_PLIST"
  echo "[gibol-ios] --dry-run passed (Team=${APPLE_TEAM_ID}, Bundle=${IOS_BUNDLE_ID}, v${APP_VERSION} b${BUILD_NUMBER})."
  exit 0
fi

if [[ "$EXPORT_ONLY" -eq 1 && -d "$ARCHIVE_PATH" ]]; then
  echo "[gibol-ios] Reusing existing archive: $ARCHIVE_PATH"
  rm -rf "$IPA_DIR"
  render_export_plist
else
  if [[ "$SKIP_SYNC" -eq 0 ]]; then
    npm run cap:sync
  fi

  mkdir -p "$OUT_DIR"
  rm -rf "$ARCHIVE_PATH" "$IPA_DIR"
  render_export_plist

  CPU_JOBS="$(sysctl -n hw.ncpu 2>/dev/null || echo 8)"
  echo "[gibol-ios] Archiving ${IOS_BUNDLE_ID} v${APP_VERSION} (${BUILD_NUMBER}) -> ${ARCHIVE_PATH}..."
  xcodebuild \
    -project "$ROOT_DIR/ios/App/App.xcodeproj" \
    -scheme App \
    -configuration Release \
    -destination "generic/platform=iOS" \
    -derivedDataPath "/tmp/gibol-ios-archive-derived" \
    -jobs "$CPU_JOBS" \
    -archivePath "$ARCHIVE_PATH" \
    DEVELOPMENT_TEAM="$APPLE_TEAM_ID" \
    PRODUCT_BUNDLE_IDENTIFIER="$IOS_BUNDLE_ID" \
    CODE_SIGN_STYLE=Automatic \
    MARKETING_VERSION="$APP_VERSION" \
    CURRENT_PROJECT_VERSION="$BUILD_NUMBER" \
    COMPILER_INDEX_STORE_ENABLE=NO \
    -allowProvisioningUpdates \
    ${ASC_AUTH_ARGS[@]+"${ASC_AUTH_ARGS[@]}"} \
    archive
fi

if [[ ! -f "$ARCHIVE_PATH/Products/Applications/App.app/PrivacyInfo.xcprivacy" ]]; then
  echo "FATAL: PrivacyInfo.xcprivacy missing inside archived App.app!" >&2
  exit 1
fi
echo "[gibol-ios] ✓ Verified PrivacyInfo.xcprivacy inside archived App.app"

echo "[gibol-ios] Exporting signed .ipa (${IOS_EXPORT_METHOD}) -> ${IPA_DIR}..."
set +e
xcodebuild \
  -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportOptionsPlist "$EXPORT_PLIST" \
  -exportPath "$IPA_DIR" \
  -allowProvisioningUpdates
EXPORT_RC=$?
if [[ "$EXPORT_RC" -ne 0 && ${#ASC_AUTH_ARGS[@]} -gt 0 ]]; then
  echo "[gibol-ios] Retrying export with ASC API Key..."
  rm -rf "$IPA_DIR"
  xcodebuild \
    -exportArchive \
    -archivePath "$ARCHIVE_PATH" \
    -exportOptionsPlist "$EXPORT_PLIST" \
    -exportPath "$IPA_DIR" \
    -allowProvisioningUpdates \
    "${ASC_AUTH_ARGS[@]}"
  EXPORT_RC=$?
fi
if [[ "$EXPORT_RC" -ne 0 && "$IOS_EXPORT_METHOD" == "app-store-connect" ]]; then
  echo "[gibol-ios] Note: 'Apple Distribution' certificate not yet in local Keychain; exporting signed Development .ipa while keeping $ARCHIVE_PATH ready for Xcode Organizer Distribute App..."
  IOS_EXPORT_METHOD="development"
  render_export_plist
  rm -rf "$IPA_DIR"
  xcodebuild \
    -exportArchive \
    -archivePath "$ARCHIVE_PATH" \
    -exportOptionsPlist "$EXPORT_PLIST" \
    -exportPath "$IPA_DIR" \
    -allowProvisioningUpdates \
    ${ASC_AUTH_ARGS[@]+"${ASC_AUTH_ARGS[@]}"}
  EXPORT_RC=$?
fi
set -e
rm -f "$EXPORT_PLIST"

if [[ "$EXPORT_RC" -ne 0 ]]; then
  exit "$EXPORT_RC"
fi

IPA_FILE="$(find "$IPA_DIR" -name "*.ipa" | head -n 1 || true)"
if [[ -z "$IPA_FILE" || ! -f "$IPA_FILE" ]]; then
  echo "FATAL: Export finished without producing an .ipa in $IPA_DIR" >&2
  exit 1
fi

shasum -a 256 "$IPA_FILE"
ls -lh "$IPA_FILE"
echo "[gibol-ios] ✓ Built signed IPA: $IPA_FILE"

if [[ "$UPLOAD_ASC" -eq 1 ]]; then
  : "${ASC_API_KEY_ID:?Set ASC_API_KEY_ID for --upload}"
  : "${ASC_API_ISSUER_ID:?Set ASC_API_ISSUER_ID for --upload}"
  if [[ -n "${ASC_API_KEY_PATH:-}" && -f "${ASC_API_KEY_PATH}" ]]; then
    mkdir -p "$HOME/.appstoreconnect/private_keys"
    DEST_P8="$HOME/.appstoreconnect/private_keys/AuthKey_${ASC_API_KEY_ID}.p8"
    if [[ "$ASC_API_KEY_PATH" != "$DEST_P8" ]]; then
      cp "$ASC_API_KEY_PATH" "$DEST_P8"
      chmod 600 "$DEST_P8"
    fi
  fi
  echo "[gibol-ios] Uploading $IPA_FILE to App Store Connect via altool..."
  xcrun altool --upload-app -f "$IPA_FILE" -t ios --apiKey "$ASC_API_KEY_ID" --apiIssuer "$ASC_API_ISSUER_ID"
fi
