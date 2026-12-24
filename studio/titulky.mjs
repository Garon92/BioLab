#!/usr/bin/env node
/**
 * Titulky filmu ve formátu WebVTT: jedna věta = jeden titulek. Používá je finish.mjs a samostatně jdou vyrobit znovu:
 *   node studio/titulky.mjs prehled meritko      přepíše out/_hotovo/<film>.vtt
 */
import { readFileSync, writeFileSync } from 'node:fs';

const json = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const clock = (t) => new Date(t * 1000).toISOString().slice(11, 23);

export function captions(film) {
  const { scenes } = json(`./out/${film}/casy.json`);
  // „á, té“ se čte, v titulku stojí „A, T“
  const written = (line) => json('./films/titulky.json').reduce((l, [said, print]) => l.replaceAll(said, print), line);
  const cues = json(`./films/${film}.text.json`).flatMap(({ id, say }) => {
    const { words } = scenes.find((s) => s.id === id);
    let at = 0;
    return say.map((line) => {
      const [first, last] = [words[at], words[(at += line.split(' ').length) - 1]];
      return { from: Math.max(0, first[1] - 0.05), to: last[2] + 0.25, line: written(line) };
    });
  });
  // dva titulky najednou by poskočily
  cues.forEach((c, k) => { if (cues[k + 1]) c.to = Math.min(c.to, cues[k + 1].from); });
  return `WEBVTT\n\n${cues.map((c) => `${clock(c.from)} --> ${clock(c.to)}\n${c.line}\n`).join('\n')}`;
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file://').href) {
  for (const film of process.argv.slice(2)) writeFileSync(new URL(`./out/_hotovo/${film}.vtt`, import.meta.url), captions(film));
}
