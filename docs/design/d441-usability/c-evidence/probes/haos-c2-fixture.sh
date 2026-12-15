#!/bin/sh
# Run only in a disposable VM with the verified candidate archive on a read-only CD.
set -eu

media=/tmp/slm-media
archive="$media/baseline.tar.gz"

case "$1" in
  supervisor)
    dir=/mnt/data/supervisor/homeassistant
    test ! -e "$dir/.storage/auth"
    ha core stop
    ;;
  2026.11.0|2026.11.2|2026.12.0)
    dir="/mnt/data/slm-c2-matrix/$1"
    test ! -e "$dir/.storage/auth"
    ;;
  *) exit 2 ;;
esac

mkdir -p "$dir/.storage"
cd "$dir"
tar -xzf "$archive"
printf '%s\n' 'default_config:' 'demo:' 'script: !include scripts.yaml' 'automation: !include automations.yaml' > configuration.yaml
printf '{}\n' > scripts.yaml
printf '[]\n' > automations.yaml
printf '%s\n' '{"version":4,"minor_version":1,"key":"onboarding","data":{"done":["core_config","integration","analytics"]}}' > .storage/onboarding

if [ "$1" = supervisor ]; then
  ha core start
  exit
fi

printf '%s\n' 'http:' '  server_port: 8123' >> configuration.yaml
name=slm-c2-matrix
image="ghcr.io/home-assistant/home-assistant:$1"
docker pull "$image"
docker image inspect --format '{{index .RepoDigests 0}}' "$image"
if docker container inspect "$name" >/dev/null 2>&1; then
  docker stop "$name"
  docker rm "$name"
fi
docker run -d --name "$name" -p 18127:8123 -v "$dir:/config" "$image"
