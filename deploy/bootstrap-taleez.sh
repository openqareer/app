#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
install -d -m 0700 -o openqareer-deploy -g openqareer-deploy /var/lib/openqareer-taleez
if [[ -n "${1:-}" ]]; then
  install -m 0600 -o openqareer-deploy -g openqareer-deploy "$1" /var/lib/openqareer-taleez/owners.jsonl
fi
test -s /var/lib/openqareer-taleez/owners.jsonl
python3 -c 'compile(open("taleez-discovery.py").read(),"taleez-discovery.py","exec")'
install -D -m 0644 taleez-discovery.py /usr/local/lib/openqareer/taleez-discovery.py
install -m 0644 openqareer-taleez.service /etc/systemd/system/
systemd-analyze verify /etc/systemd/system/openqareer-taleez.service
systemctl daemon-reload
systemctl enable openqareer-taleez.service
systemctl restart openqareer-taleez.service
systemctl is-active openqareer-taleez.service
