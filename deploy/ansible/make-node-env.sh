#!/usr/bin/env bash
# Создаёт заготовку <секреты>/<узел>/openqareer.env: значения, которые создаются заново на узле, генерируются,
# значения владельца остаются пустыми строками. Значения не печатаются. Существующий файл не перезаписывается.
# Использование: make-node-env.sh <узел>
set -euo pipefail
node="${1:?узел, например ru-1}"
[[ "$node" =~ ^[a-z]+-[0-9]+$ ]] || { echo "имя узла вида ru-1" >&2; exit 2; }
dir="${OPENQAREER_SECRETS_DIR:-$HOME/.openqareer/secrets}/$node"
file="$dir/openqareer.env"
[ ! -e "$file" ] || { echo "$file уже есть: не перезаписывается" >&2; exit 3; }
umask 077
set -o noclobber
mkdir -p "$dir"
token="$(head -c 48 /dev/urandom | base64 | tr '+/' '-_' | tr -d '=\n')"
{
  echo "# Узел $node. Создано make-node-env.sh; значения владельца заполняются вручную (см. docs/node-env.md)."
  echo "OPENQAREER_PREVIEW_API_TOKEN=$token"
  echo "OPENQAREER_DATA_ENCRYPTION_KEY="
  echo "OPENQAREER_PUBLIC_URL="
  echo "OPENQAREER_RESEND_API_KEY="
  echo "OPENQAREER_ACCOUNT_EMAIL_FROM="
} > "$file"
echo "создан $file (права 0600); пустые значения нужно заполнить до применения"
