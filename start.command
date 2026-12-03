#!/bin/bash
# Double-click to run Public Ground on this Mac at http://localhost:8765
cd "$(dirname "$0")"
PORT=8765
( sleep 1; open "http://localhost:$PORT/index.html" ) &
echo "Public Ground is running at http://localhost:$PORT  (close this window to stop it)"
python3 -m http.server $PORT --bind 127.0.0.1
