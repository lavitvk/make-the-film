#!/bin/bash
cd "$(dirname "$0")"
while pgrep -f "run_all.sh 1 2 3" >/dev/null; do sleep 20; done
./run_all.sh 8 9 >> run_all.log 2>&1
