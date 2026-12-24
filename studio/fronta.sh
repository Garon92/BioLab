#!/bin/zsh
# Natáčí jeden film za druhým podle seznamu studio/out/_log/fronta.txt; soubor out/_log/konec frontu zavře.
cd "$(dirname "$0")/.." && L=studio/out/_log && touch $L/fronta.txt $L/natoceno.txt
while true; do
  f=$(grep -vxFf $L/natoceno.txt $L/fronta.txt | head -1)
  if [ -z "$f" ]; then [ -e $L/konec ] && break; sleep 15; continue; fi
  echo "$(date +%H:%M) točím $f"
  if nice -n 5 node studio/render.mjs $f --size 1920x1080 --samples ${VZORKY:-32} > $L/render-$f.log 2>&1; then echo "$(date +%H:%M) hotovo $f"; else echo "$(date +%H:%M) CHYBA $f: $(tail -2 $L/render-$f.log)"; fi
  echo $f >> $L/natoceno.txt
done
