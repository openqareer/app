#!/usr/bin/env bash
# B851: WebKit's system libraries come from apt, about 190 MB. The runner's first
# mirror (azure.archive.ubuntu.com) sometimes crawls: on 14.12, 17:00-18:30 UTC,
# three jobs went red after two 6-minute attempts against it. A retry drops that
# mirror, apt takes the next one in the list and keeps what it already downloaded.
# The workflow step's timeout covers the three attempts.
set -uo pipefail

mirrors="${APT_MIRRORS_FILE:-/etc/apt/apt-mirrors.txt}"

install_deps() {
  sudo timeout -k 15s "$1" "$(command -v node)" node_modules/@playwright/test/cli.js install-deps webkit
}

attempt=1
for limit in 4m 6m 6m; do
  install_deps "$limit" && exit 0
  printf 'apt attempt %s failed\n' "$attempt"
  attempt=$((attempt + 1))
  if [ -f "$mirrors" ]; then
    sudo sed -i.bak '/azure\.archive\.ubuntu\.com/d' "$mirrors"
  fi
  # A kill in the middle of unpacking leaves dpkg locked out until this runs.
  sudo dpkg --configure -a || echo 'dpkg --configure -a failed, retrying anyway'
done
exit 1
