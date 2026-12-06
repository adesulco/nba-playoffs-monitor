#!/usr/bin/env bash
# ============================================================================
# Gibol (id.kasstudio.gibol) — Signed Android App Bundle (.aab) & APK Builder
# Strictly resolves JDK 21 (Capacitor 8 + Gradle 8.14 requirement), auto-loads
# gitignored `.env.release` literally (never `source`), builds signed `.aab` +
# `.apk` via `-Pandroid.injected.signing.*`, and verifies `jarsigner` + SHA-256.
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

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

is_java_21() {
  local home="${1:-}"
  [[ -n "$home" && -x "$home/bin/java" ]] && "$home/bin/java" -version 2>&1 | grep -qE 'version "21\.'
}

if ! is_java_21 "${JAVA_HOME:-}"; then
  unset JAVA_HOME
  for candidate in \
    "$HOME/Library/Java/JavaVirtualMachines/jdk-21.0.12.1+1/Contents/Home" \
    "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home" \
    "/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home" \
    "/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
    "$HOME/Applications/Android Studio.app/Contents/jbr/Contents/Home"; do
    if is_java_21 "$candidate"; then
      export JAVA_HOME="$candidate"
      break
    fi
  done
  if [[ -z "${JAVA_HOME:-}" ]] && /usr/libexec/java_home -v 21 >/dev/null 2>&1; then
    cand_jh="$(/usr/libexec/java_home -v 21 2>/dev/null || true)"
    if is_java_21 "$cand_jh"; then
      export JAVA_HOME="$cand_jh"
    fi
  fi
fi

if [[ -z "${JAVA_HOME:-}" ]]; then
  echo "FATAL: JDK 21 required for Capacitor 8 Gradle build (install via: brew install openjdk@21)"
  exit 1
fi
export PATH="$JAVA_HOME/bin:$PATH"

DRY_RUN=0
SKIP_SYNC=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --skip-sync) SKIP_SYNC=1 ;;
  esac
done

echo "[gibol-android] Using JAVA_HOME=$JAVA_HOME"
if [[ "$SKIP_SYNC" -eq 0 ]]; then
  npm run cap:sync
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "[gibol-android] --dry-run passed (JDK 21 verified, Capacitor 8 assets synced)."
  exit 0
fi

IS_SIGNED=0
GRADLE_SIGN_ARGS=()
if [[ -n "${GIBOL_ANDROID_KEYSTORE_PATH:-}" ]]; then
  : "${GIBOL_ANDROID_KEYSTORE_PASSWORD:?Set GIBOL_ANDROID_KEYSTORE_PASSWORD when GIBOL_ANDROID_KEYSTORE_PATH is set}"
  : "${GIBOL_ANDROID_KEY_ALIAS:?Set GIBOL_ANDROID_KEY_ALIAS when GIBOL_ANDROID_KEYSTORE_PATH is set}"
  : "${GIBOL_ANDROID_KEY_PASSWORD:?Set GIBOL_ANDROID_KEY_PASSWORD when GIBOL_ANDROID_KEYSTORE_PATH is set}"
  GRADLE_SIGN_ARGS=(
    "-Pandroid.injected.signing.store.file=${GIBOL_ANDROID_KEYSTORE_PATH}"
    "-Pandroid.injected.signing.store.password=${GIBOL_ANDROID_KEYSTORE_PASSWORD}"
    "-Pandroid.injected.signing.key.alias=${GIBOL_ANDROID_KEY_ALIAS}"
    "-Pandroid.injected.signing.key.password=${GIBOL_ANDROID_KEY_PASSWORD}"
  )
  IS_SIGNED=1
  echo "[gibol-android] Injected release keystore signing enabled (alias=${GIBOL_ANDROID_KEY_ALIAS})."
else
  echo "[gibol-android] Building unsigned release bundle (set GIBOL_ANDROID_KEYSTORE_PATH or .env.release to sign)."
fi

APP_VER="$(node -p "require('./package.json').version")"
OUT_DIR="$ROOT_DIR/release-out/android"
AAB_OUT="$OUT_DIR/gibol-v${APP_VER}.aab"
APK_OUT="$OUT_DIR/gibol-v${APP_VER}.apk"

cd "$ROOT_DIR/android"
if [[ "$IS_SIGNED" -eq 1 ]]; then
  ./gradlew bundleRelease assembleRelease ${GRADLE_SIGN_ARGS[@]+"${GRADLE_SIGN_ARGS[@]}"}
else
  ./gradlew bundleRelease
fi

mkdir -p "$OUT_DIR"
cp app/build/outputs/bundle/release/app-release.aab "$AAB_OUT"

if [[ "$IS_SIGNED" -eq 1 ]]; then
  jarsigner -verify "$AAB_OUT" >/dev/null
  echo "[gibol-android] ✓ Verified jarsigner signature on $AAB_OUT"
  RAW_APK="$(find app/build/outputs/apk/release -name "*.apk" | head -n 1 || true)"
  if [[ -n "$RAW_APK" && -f "$RAW_APK" ]]; then
    cp "$RAW_APK" "$APK_OUT"
    jarsigner -verify "$APK_OUT" >/dev/null
    echo "[gibol-android] ✓ Verified jarsigner signature on $APK_OUT"
    shasum -a 256 "$APK_OUT"
  fi
fi

shasum -a 256 "$AAB_OUT"
ls -lh "$OUT_DIR"/gibol-v"${APP_VER}".*
echo "[gibol-android] ✓ Built $AAB_OUT"
