cd /home/claude/suknie
for j in n:skora w:fale k:szafir s:zimowa w:warkocz k:rubin s:balowa w:loki k:wianek s:rozana w:kok k:perly s:lesna w:dwa k:gwiazdy s:gwiezdna w:proste k:snieg s:krolewska w:kucyk k:motyle s:motylowa w:korona k:laur s:morska w:pol k:ametyst s:sloneczna w:krolewna k:polne s:biala w:koczki s:pawia w:grzywka s:jesienna w:bob s:fiolkowa w:elegancki s:zaczarowana; do
 f=r/${j/:/_}.png; [ -f $f ] && continue; timeout 1500 python3 -W ignore stroje.py $j .75 22 $PWD/r/tmp.png > r/log_${j/:/_} 2>&1 && mv r/tmp.png $f
done; touch r/KONIEC
