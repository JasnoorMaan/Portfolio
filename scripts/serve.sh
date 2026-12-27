#!/bin/sh
cd "$(dirname "$0")/.." && mkdir -p .run
running() { [ -f .run/pid ] && ps -p "$(cat .run/pid)" -o command= | grep -q vite; }
if [ "$1" = stop ]; then
  if running; then kill "$(cat .run/pid)" && echo stopped; else echo "not running"; fi
  rm -f .run/pid
elif running; then
  echo "already running"
else
  nohup node_modules/.bin/vite preview --mode preview >.run/serve.log 2>&1 </dev/null &
  echo $! >.run/pid
  sleep 1
  echo "http://localhost:5331"
fi
