python3 chrome.py lily 2 64 out=/home/claude/ch/r/lily2x.png 2>&1 | grep -E "rror| s$"
for i in $(seq 0 23); do o=$(python3 -c "t=$i/23; print(round(.30+.70*(t*t*(3-2*t)*.35+t*.65),4))"); python3 chrome.py lily 1.2 36 open=$o crop=1190,140,1710,600 out=/home/claude/ch/bloom/$(printf %02d $i).png 2>&1 | grep -E "rror| s$"; done
