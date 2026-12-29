#!/bin/bash
# A new, empty browser for one job. Only this computer can reach it: the agent goes through the runner's gate.
set -euo pipefail
cd ~/.hestia-runner
docker rm -f runner-browser >/dev/null 2>&1 || true
docker run -d --name runner-browser --restart no --network runner-browser --ip 172.30.0.2 -p 127.0.0.1:19222:9222 \
  --memory 2560m --memory-swap 2560m --cpus 2 --pids-limit 512 --cap-drop ALL --security-opt no-new-privileges \
  -e OPENCLAW_BROWSER_CDP_AUTH_TOKEN="$(cat browser.token)" -e OPENCLAW_BROWSER_HEADLESS=0 -e OPENCLAW_BROWSER_ENABLE_NOVNC=0 \
  -e OPENCLAW_BROWSER_CDP_PORT=9222 -e OPENCLAW_BROWSER_NO_SANDBOX=1 -e TZ=Europe/London -e LANG=en_GB.UTF-8 \
  -v ~/.hestia-runner/chromium-flags:/etc/chromium.d/hestia:ro \
  openclaw-sandbox-browser:trixie-slim >/dev/null
