cd /home/claude/suknie
for p in gora luz bok boki klask dol skok; do for k in krolik mis kotka; do [ -f d/$k-$p.png ] || { timeout 400 python3 -W ignore tancerz.py $k $p .42 22 $PWD/d/tmp.png >d/log 2>&1 && mv d/tmp.png d/$k-$p.png; }; done; done; touch d/KONIEC
