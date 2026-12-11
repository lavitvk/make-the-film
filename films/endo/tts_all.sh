#!/bin/bash
cd /tmp/claude-0/s/847678059755/scratchpad
for N in 1 2 3 4 5 6 7 8 9 10; do mkdir -p /home/user/make-the-film/films/endo/voice/q$N
SPEED=1.0 ./st3/bin/python -u tts_drive.py /home/user/VoiceStudio/backend/engines/supertonic3/sidecar.py /home/user/make-the-film/films/endo/lines_q$N.json /home/user/make-the-film/films/endo/voice/q$N M1 2>/dev/null | tail -1; echo "q$N tts done"; done
