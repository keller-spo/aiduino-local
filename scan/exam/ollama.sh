#!/bin/bash
# Installs Ollama on a machine of GitHub and waits until it answers
set -e
for try in 1 2 3; do curl -fsSL https://ollama.com/install.sh | sh && break; sleep 20; done
for i in $(seq 30); do curl -fs http://127.0.0.1:11434/api/version && exit 0; [ "$i" = 5 ] && (nohup ollama serve >/tmp/ollama.log 2>&1 &); sleep 2; done
exit 1
