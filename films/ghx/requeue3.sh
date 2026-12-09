#!/bin/bash
cd "$(dirname "$0")"
while pgrep -f "requeue2.sh|run_all.sh" >/dev/null; do sleep 20; done
./run_all.sh 4 5 >> run_all.log 2>&1
