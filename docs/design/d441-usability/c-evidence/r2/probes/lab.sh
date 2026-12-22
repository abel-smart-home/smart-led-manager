#!/bin/sh
# Reconocimiento de DEF-D441-C-01. Ejecutar solo en SLM-C2-R2-Disposable.
set -eu

config=/mnt/data/supervisor/homeassistant
scratch=/mnt/data/slm-r2
web="$config/www/slm-r2"
store="$config/.storage/core.config_entries"
proof_marker="$scratch/fixture-only"

if [ "$1" = provision ]; then
    test ! -e "$proof_marker"
    test ! -e "$config/custom_components/smart_led_manager"
    ha core stop
    mkdir -p "$config/.storage" "$scratch" "$web"
    cd "$config"
    tar -xzf /tmp/slm-media/baseline.tar.gz
    cp /tmp/slm-media/lab.sh "$scratch/lab.sh"
    cp /tmp/slm-media/candidate.tar.gz "$scratch/candidate.tar.gz"
    printf '%s\n' 'default_config:' 'demo:' 'script: !include scripts.yaml' 'automation: !include automations.yaml' > configuration.yaml
    printf '{}\n' > scripts.yaml
    printf '[]\n' > automations.yaml
    printf '%s\n' '{"version":4,"minor_version":1,"key":"onboarding","data":{"done":["core_config","integration","analytics"]}}' > .storage/onboarding
    printf '%s\n' 'D441-R2 disposable fixture' > "$proof_marker"
    ha core start
    exit
fi

test "$(cat "$proof_marker")" = "D441-R2 disposable fixture"
action="$1"
case "$action" in
    update)
        ha core stop
        cd "$config"
        tar -xzf "$scratch/candidate.tar.gz"
        ha core start
        exit
        ;;
    watchdog)
        ha core options --watchdog=false
        ha core info --raw-json | grep -Eq '"watchdog":[[:space:]]*false'
        printf '%s\n' '{"watchdog":false}' > "$web/watchdog.json"
        exit
        ;;
esac
label="$2"
mode="$3"
case "$label" in ''|*[!a-z0-9-]*) exit 2;; esac
case "$mode" in ''|*[!a-f0-9]*) exit 2;; esac
test "${#mode}" -eq 32

emit() {
    suffix="$1"
    running="$(docker inspect -f '{{.State.Running}}' homeassistant)"
    exit_code="$(docker inspect -f '{{.State.ExitCode}}' homeassistant)"
    path="$store"
    state=file
    if [ -d "$store" ]; then
        path="$scratch/$label.original"
        state=directory
    fi
    digest="$(sha256sum "$path" | cut -d ' ' -f 1)"
    hits=0
    if grep -Fq "$mode" "$path"; then hits=1; fi
    printf '{"label":"%s","sha256":"%s","containsMode":%s,"storePath":"%s","coreRunning":%s,"exitCode":%s}\n' \
        "$label" "$digest" "$hits" "$state" "$running" "$exit_code" > "$web/$label$suffix.json"
}

restore() {
    if [ -d "$store" ]; then
        test -f "$scratch/$label.original"
        rmdir "$store"
        mv "$scratch/$label.original" "$store"
    fi
}

case "$action" in
    snapshot)
        emit ''
        ;;
    lock)
        test -f "$store"
        test ! -e "$scratch/$label.original"
        mv "$store" "$scratch/$label.original"
        mkdir "$store"
        emit '-locked'
        ;;
    ordered)
        ha core stop
        test "$(docker inspect -f '{{.State.Running}}' homeassistant)" = false
        emit '-stopped'
        restore
        emit '-restored'
        ha core start
        ;;
    abrupt)
        test -f "$web/watchdog.json"
        docker kill --signal=KILL homeassistant
        test "$(docker inspect -f '{{.State.Running}}' homeassistant)" = false
        test "$(docker inspect -f '{{.State.ExitCode}}' homeassistant)" = 137
        emit '-stopped'
        restore
        emit '-restored'
        ha core start
        ;;
    *) exit 2 ;;
esac
