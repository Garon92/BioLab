#!/bin/zsh
# Dokončuje natočené filmy: vypíše zvuky, smíchá stopu, sestříhá MP4 + titulky a zkontroluje obraz.
#   FFMPEG=… ./dokonci.sh        bere filmy z out/_log/natoceno.txt, výsledek dává do out/_hotovo/
# Skončí, až existuje out/_log/konec a nic nezbývá. Přepracovat film: smazat out/_hotovo/<film>.mp4.
cd ${0:a:h}; mkdir -p out/_hotovo out/_log; touch out/_log/natoceno.txt
while true; do
  dalsi=''
  for f in $(cat out/_log/natoceno.txt); do [[ -f out/_hotovo/$f.mp4 || -f out/_hotovo/$f.chyba ]] || { dalsi=$f; break; }; done
  if [[ -z $dalsi ]]; then [[ -f out/_log/konec ]] && break; sleep 15; continue; fi
  f=$dalsi; log=out/_log/hotovo-$f.log
  if { node sounds.mjs $f && nice -n 5 .venv/bin/python -I voice/mix.py $f && nice -n 5 node finish.mjs $f --size 1920x1080 --preset slow --crf 24 --kam $PWD/out/_hotovo/_$f.mp4 && .venv/bin/python -I check-video.py $FFMPEG out/_hotovo/_$f.mp4 90; } > $log 2>&1; then
    for e in vtt jpg mp4; do mv out/_hotovo/_$f.$e out/_hotovo/$f.$e; done; echo "$(date +%H:%M) $f · $(grep ' MB' $log | sed 's/.* · //') · $(grep 'skoky' $log)"
  else echo "$(date +%H:%M) CHYBA $f"; tail -3 $log; touch out/_hotovo/$f.chyba; fi
done
echo konec
