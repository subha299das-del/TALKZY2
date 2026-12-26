#!/usr/bin/env bash
set -euo pipefail
if [[ "$(id -u)" -ne 0 ]]; then echo "Run as root: sudo -E bash prepare-ubuntu.sh" >&2; exit 1; fi
if [[ ! -f /etc/os-release ]] || ! grep -q 'ID=ubuntu' /etc/os-release; then echo "This installer supports Ubuntu only." >&2; exit 1; fi
if [[ -z "${SSH_ALLOWED_CIDR:-}" ]]; then echo "Set SSH_ALLOWED_CIDR to your trusted public IP/CIDR before running." >&2; exit 1; fi
apt-get update
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker fail2ban
ufw allow from "$SSH_ALLOWED_CIDR" to any port 22 proto tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw allow 7881/tcp
ufw allow 50000:50100/udp
ufw --force enable
echo "Docker and baseline firewall installed. PostgreSQL is intentionally not exposed."
echo "Verify the provider firewall also restricts SSH to your trusted IP."
