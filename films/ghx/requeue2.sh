#!/bin/bash
cd "$(dirname "$0")"
while pgrep -f "requeue.sh|run_all.sh" >/dev/null; do sleep 20; done
./run_all.sh 10 >> run_all.log 2>&1
