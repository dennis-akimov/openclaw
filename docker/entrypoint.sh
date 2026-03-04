#!/bin/sh
# Auto-install plugins listed in OPENCLAW_AUTO_PLUGINS env var.
# Format: comma-separated, each entry is either:
#   - npm package name (e.g. "some-plugin")
#   - github:owner/repo (e.g. "github:binglius/claw-search")
if [ -n "$OPENCLAW_AUTO_PLUGINS" ]; then
  IFS=','
  for entry in $OPENCLAW_AUTO_PLUGINS; do
    entry=$(echo "$entry" | xargs)  # trim whitespace
    [ -z "$entry" ] && continue

    case "$entry" in
      github:*)
        repo="${entry#github:}"
        plugin_id=$(echo "$repo" | sed 's|.*/||')
        if [ ! -d "$HOME/.openclaw/extensions/$plugin_id" ]; then
          echo "[entrypoint] Cloning plugin from GitHub: $repo"
          git clone --depth 1 "https://github.com/$repo.git" "$HOME/.openclaw/extensions/$plugin_id" 2>&1 || {
            echo "[entrypoint] Warning: failed to clone $repo"
            continue
          }
          if [ -f "$HOME/.openclaw/extensions/$plugin_id/package.json" ]; then
            echo "[entrypoint] Installing plugin dependencies..."
            cd "$HOME/.openclaw/extensions/$plugin_id" && npm install --omit=dev 2>&1 || true
            cd /home/node
          fi
        fi
        ;;
      *)
        plugin_id="$entry"
        if [ ! -d "$HOME/.openclaw/extensions/$plugin_id" ]; then
          echo "[entrypoint] Installing plugin from npm: $entry"
          node dist/index.js plugins install "$entry" 2>&1 || echo "[entrypoint] Warning: failed to install $entry"
        fi
        ;;
    esac
  done
  unset IFS
fi

exec "$@"
