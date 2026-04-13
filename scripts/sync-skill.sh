#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO_ROOT/skill"
DEST="/home/openclaw/.openclaw/workspace-personal-os/skills/focus-todo"

mkdir -p "$DEST"
rm -rf "$DEST"/*
cp -R "$SRC"/. "$DEST"/

echo "Synced skill from $SRC to $DEST"
