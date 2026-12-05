#!/usr/bin/env bash
# Auto-apply local patches at deploy time (called from the deploy workflow
# right after checkout, before any build step).
#
# - Idempotent: a patch whose marker is already present in the source is skipped.
# - Loud failure: if a patch no longer applies to the current upstream code,
#   this script exits non-zero, the deploy stops, and production keeps running
#   the previous version. Adapt the .patch file to the new upstream and re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

apply_patch() {
  local patch_file="$1" marker_file="$2" marker="$3"
  if grep -q "$marker" "$marker_file"; then
    echo "== $patch_file: already applied, skipping"
    return 0
  fi
  echo "== $patch_file: applying"
  git apply --check "$patch_file"
  git apply "$patch_file"
  echo "== $patch_file: applied"
}

apply_patch "patches/subdomain-register.patch" "mail-worker/src/utils/email-utils.js" "isAllowedDomain"
