#!/bin/bash
# Installs Ollama on a machine of GitHub and waits until it answers
set -e
lscpu | grep 'Model name' || true
# Room for the big ones. Nothing of this is needed here.
(sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc /usr/local/.ghcup >/dev/null 2>&1 &)
for try in 1 2 3; do curl -fsSL https://ollama.com/install.sh | sh && break; sleep 20; done
# If the memory is full, GitHub stops the whole machine and everything it has done is lost. So there is only one
# model at a time, old questions are not kept (that would take up to 8 GB), some disk helps out, and a model that needs too much is stopped alone.
sudo mkdir -p /etc/systemd/system/ollama.service.d
sudo tee /etc/systemd/system/ollama.service.d/exam.conf >/dev/null <<'END'
[Service]
Environment=OLLAMA_MAX_LOADED_MODELS=1
Environment=OLLAMA_NUM_PARALLEL=1
Environment=LLAMA_ARG_CACHE_RAM=0
MemoryMax=13500M
OOMPolicy=continue
OOMScoreAdjust=900
END
sudo fallocate -l 10G /swap-exam && sudo chmod 600 /swap-exam && sudo mkswap /swap-exam >/dev/null && sudo swapon /swap-exam || echo 'No room for more swap'
# Write downloads to the disk at once, or gigabytes of them wait in the memory
sudo sysctl -q vm.dirty_bytes=268435456 vm.dirty_background_bytes=67108864 || true
sudo systemctl daemon-reload && sudo systemctl restart ollama || true
free -m; df -h / | tail -1
for i in $(seq 30); do curl -fs http://127.0.0.1:11434/api/version && exit 0; [ "$i" = 8 ] && (OLLAMA_MAX_LOADED_MODELS=1 nohup ollama serve >/tmp/ollama.log 2>&1 &); sleep 2; done
exit 1
