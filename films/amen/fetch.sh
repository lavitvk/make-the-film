#!/bin/bash
# download urls.txt entries into img/ and convert to jpg/
cd "$(dirname "$0")"
while read n u; do [ -f jpg/$n.jpg ] && continue
  curl -sSfL -o img/$n.png "$u" && ffmpeg -nostdin -loglevel error -y -i img/$n.png -q:v 2 jpg/$n.jpg && echo "ok $n"
done < urls.txt
