#!/usr/bin/env bash
# Run as the deployment user from the existing production checkout, never as root.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
root="$(pwd -P)"
account="$(id -un)"
repo="${1:-lecaongoclinh/troday}"
if [[ "$EUID" == 0 || ! "$account" =~ ^[a-z_][a-z0-9_-]*$ || ! "$root" =~ ^/[a-zA-Z0-9_./-]+$ ||
      ! "$repo" =~ ^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$ ]]; then
  echo "Run as your normal VPS user. Check installation path and owner/repo." >&2
  exit 1
fi
test -s deploy/.env && test -s deploy/migrations.sha256 || {
  echo "Install the current ZIP and complete deploy/VPS.md first." >&2
  exit 1
}
getent group docker >/dev/null
sudo bash deploy/dc.sh config --quiet
sudo install -d -m 0700 /etc/troday
sudo install -d -m 0700 -o "$account" .cache .cache/cd .cache/backups
if ! sudo test -s /etc/troday/github_token || [[ "${2:-}" == --rotate ]]; then
  read -r -s -p "Fine-grained GitHub token (input hidden): " token
  echo
  [[ -n "$token" ]]
  printf '%s\n' "$token" | sudo tee /etc/troday/github_token >/dev/null
  unset token
  sudo chmod 0600 /etc/troday/github_token
fi

sudo tee /etc/systemd/system/troday-deploy@.service >/dev/null <<EOF
[Unit]
Description=Troday application release (%i)
Wants=network-online.target
After=network-online.target docker.service
Requires=docker.service

[Service]
Type=oneshot
User=$account
SupplementaryGroups=docker
WorkingDirectory=$root
UMask=0077
NoNewPrivileges=yes
LoadCredential=github_token:/etc/troday/github_token
Environment=TRODAY_REPO=$repo
ExecStart=/usr/bin/python3 -I -u $root/deploy/update.py --%i
TimeoutStartSec=90min
EOF

sudo tee /etc/systemd/system/troday-deploy.timer >/dev/null <<'EOF'
[Unit]
Description=Check main for a new Troday release

[Timer]
OnBootSec=2min
OnUnitInactiveSec=2min
AccuracySec=10s
Unit=troday-deploy@update.service

[Install]
WantedBy=timers.target
EOF
sudo systemctl daemon-reload
sudo systemctl start troday-deploy@check.service
sudo journalctl -u troday-deploy@check.service -n 12 --no-pager
echo 'Enable automatic updates when ready with sudo systemctl enable --now troday-deploy.timer'
