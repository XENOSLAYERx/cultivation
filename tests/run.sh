#!/bin/bash
# Runs the in-engine tests on a Bedrock Dedicated Server. Linux, needs python3.
#   BDS=/path/to/bedrock-server tests/run.sh all
#   BDS=/path/to/bedrock-server tests/run.sh story:1 bosses:0 perf
# Each test gets its own throw-away server folder (under build/srv) and a fresh world with the Beta APIs experiment on, which only
# the tests need (simulated players). The shipped packs are never modified. JOBS=n runs n servers at once (default 3).
ROOT=$(cd "$(dirname "$0")/.." && pwd); BDS=${BDS:?set BDS to the folder of an unpacked Bedrock Dedicated Server}; WORK=$ROOT/build/srv; mkdir -p "$WORK"
ALL="world:0 world:1 world:2 world:3 world:4 world:5 story:0 story:1 story:2 story:3 story:4 story:5 story:6 trials:0 trials:1 trials:2 trials:3 trials:4 trials:5 life:0 life:1 life:2 ritual:0 ritual:1 ritual:2 ritual:3 ritual:4 techniques:0 techniques:1 techniques:2 techniques:3 bosses:0 bosses:1 enemies:0 threat:0 craftbeast:0 craftbeast:1 craftbeast:2 craftbeast:3 balance:0 balance:1 balance:2 balance:3 balance:4 balance:5 perf:0"

serve() { # folder, log, seconds, stop pattern
  local d=$1 log=$2 max=$3 pat=$4 p; rm -f "$d/in"; mkfifo "$d/in"; : > "$log"; (cd "$d" && LD_LIBRARY_PATH=. exec timeout "$max" ./bedrock_server < in > "$log" 2>&1) & p=$!; exec 9> "$d/in"
  for ((i = 0; i < max * 5; i++)); do kill -0 $p 2>/dev/null || break; grep -aqE "$pat" "$log" && break; sleep 0.2; done; echo stop >&9 2>/dev/null; for ((i = 0; i < 60; i++)); do kill -0 $p 2>/dev/null || break; sleep 0.2; done; exec 9>&-; kill $p 2>/dev/null; wait $p 2>/dev/null
}
one() {
  local t=${1%%:*} part=${1#*:}; [ "$part" = "$1" ] && part=0; local k=${t}_$part d=$WORK/${t}_$part log=$WORK/${t}_$part.log n=$(( $(echo "$t$part" | cksum | cut -d' ' -f1) % 900 ))
  rm -rf "$d"; mkdir -p "$d/worlds/poti" "$d/development_behavior_packs" "$d/development_resource_packs"
  for f in "$BDS"/*; do case $(basename "$f") in worlds|development_*|server.properties|bedrock_server|ContentLog*) ;; *) ln -s "$f" "$d/";; esac; done; cp "$BDS/bedrock_server" "$d/"
  grep -vE '^(server-port|server-portv6|level-name|level-seed|content-log-console-output-enabled|content-log-level|online-mode)=' "$BDS/server.properties" > "$d/server.properties"; printf '\nserver-port=%s\nserver-portv6=%s\nlevel-name=poti\nlevel-seed=12345\nonline-mode=false\ncontent-log-console-output-enabled=true\ncontent-log-level=verbose\n' $((30000 + n * 2)) $((30001 + n * 2)) >> "$d/server.properties"
  local bp=$d/development_behavior_packs/poti; cp -r "$ROOT/packs/PathOfTheImmortal_BP" "$bp"; ln -s "$ROOT/packs/PathOfTheImmortal_RP" "$d/development_resource_packs/poti"
  python3 - "$ROOT/packs" "$d/worlds/poti" <<'P'
import json, sys
for a, b in (('BP', 'behavior'), ('RP', 'resource')): h = json.load(open(f'{sys.argv[1]}/PathOfTheImmortal_{a}/manifest.json'))['header']; json.dump([{'pack_id': h['uuid'], 'version': h['version']}], open(f'{sys.argv[2]}/world_{b}_packs.json', 'w'))
P
  serve "$d" "$log" 60 "Server started"
  python3 - "$ROOT/tools" "$d/worlds/poti/level.dat" "$bp/manifest.json" <<'P'
import sys, json, struct; sys.path.insert(0, sys.argv[1]); import nbt
f = sys.argv[2]; b = open(f, 'rb').read(); d = nbt.load(b[8:]); d['experiments'] = {k: nbt.Byte(1) for k in ('experiments_ever_used', 'saved_with_toggled_experiments', 'gametest')}; d['cheatsEnabled'] = d['commandsEnabled'] = nbt.Byte(1); o = nbt.dump(d)
for g in (f, f + '_old'): open(g, 'wb').write(b[:4] + struct.pack('<i', len(o)) + o)
m = json.load(open(sys.argv[3])); m['dependencies'].append({'module_name': '@minecraft/server-gametest', 'version': '1.0.0-beta'}); json.dump(m, open(sys.argv[3], 'w'))
P
  mkdir -p "$bp/scripts/test"; cp "$ROOT"/tests/engine/*.js "$bp/scripts/test/"; echo "export const PART = $part;" > "$bp/scripts/test/part.js"; echo "import \"./test/$t.test.js\";" >> "$bp/scripts/main.js"
  serve "$d" "$log" 130 '\[TEST\] DONE|SyntaxError|Plugin .*error'
  local done=$(grep -a '\[TEST\] DONE' "$log" | sed 's/.*DONE [^:]*: //'); echo "$1: ${done:-did not finish, see $log}"; grep -a '\[TEST\] \(FAIL\|CRASH\)\|\[Path of the Immortal\]' "$log" | sed 's/.*\[TEST\]/   /' | cut -c1-220; rm -rf "$d"; [[ $done == *", 0 failed" ]]
}
export -f one serve; export ROOT BDS WORK; [ "$1" = all ] && set -- $ALL; [ $# = 0 ] && { sed -n 2,7p "$0"; exit 1; }
printf '%s\n' "$@" | xargs -P "${JOBS:-3}" -I{} bash -c 'one {}'; r=$?; [ $r = 0 ] && echo "All green." || echo "Some tests failed."; exit $r
