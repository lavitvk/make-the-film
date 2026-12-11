#!/bin/bash
cd "$(dirname "$0")"
while pgrep -f "run_all.sh 3 4 5" >/dev/null; do sleep 20; done
./run_all.sh 9 >> run_all.log 2>&1
