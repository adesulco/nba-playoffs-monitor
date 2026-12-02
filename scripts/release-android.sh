#!/usr/bin/env bash
# ============================================================================
# Gibol (id.kasstudio.gibol) — Capacitor 8 Android App Bundle (.aab) Builder
# Strictly resolves JDK 21 (Capacitor 8 + Gradle 8.14 requirement).
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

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
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
fi

echo "[gibol-android] Using JAVA_HOME=$JAVA_HOME"
npm run cap:sync

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "[gibol-android] --dry-run passed (JDK 21 verified, Capacitor 8 assets synced)."
  exit 0
fi

APP_VER="$(node -p "require('./package.json').version")"
cd "$ROOT_DIR/android"
./gradlew bundleRelease
mkdir -p "$ROOT_DIR/release-out/android"
cp app/build/outputs/bundle/release/app-release.aab "$ROOT_DIR/release-out/android/gibol-v${APP_VER}.aab"
echo "[gibol-android] ✓ Built release-out/android/gibol-v${APP_VER}.aab"
