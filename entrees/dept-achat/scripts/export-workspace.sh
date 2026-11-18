#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_PATH="${1:-/tmp/dept-achat-b0-export.tar.gz}"

mkdir -p "$(dirname "${OUT_PATH}")"

tar -czf "${OUT_PATH}" \
  -C "${ROOT_DIR}" \
  --exclude='node_modules' \
  --exclude='./dist' \
  --exclude='./build' \
  --exclude='./coverage' \
  --exclude='./data' \
  --exclude='*.sqlite*' \
  --exclude='.git' \
  --exclude='.playwright-cli' \
  --exclude='bun.lock' \
  --exclude='.env' \
  --exclude='.env.local' \
  --exclude='.env.*.local' \
  --exclude='*.log' \
  .

SHA256="$(sha256sum "${OUT_PATH}" | awk '{print $1}')"
FILE_COUNT="$(tar -tzf "${OUT_PATH}" | wc -l | tr -d ' ')"

echo "EXPORT_PATH=${OUT_PATH}"
echo "EXPORT_SHA256=${SHA256}"
echo "EXPORT_ENTRIES=${FILE_COUNT}"
