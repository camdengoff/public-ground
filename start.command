#!/bin/bash
# Double-click to run Public Ground on this Mac at http://localhost:8765
cd "$(dirname "$0")"
PORT=8765
( sleep 1; open "http://localhost:$PORT/index.html" ) &
python3 server.py $PORT
