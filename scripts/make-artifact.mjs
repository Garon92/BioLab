#!/usr/bin/env node
/**
 * Z výstupu `vite build --mode single` (dist-single/index.html, vše vložené do jednoho souboru) udělá:
 * - dist-single/BioLab.html – celý dokument k otevření dvojklikem, bez serveru
 * - dist-single/BioLab-artifact.html – stejná stránka bez obalu <html>/<head>/<body> pro publikování
 *   jako Artifact (obal doplní hostitel): nahoře <title> a meta, pak fonty, styly, kořenový prvek a skripty
 */
import { copyFileSync, readFileSync, writeFileSync, statSync } from 'node:fs';

const input = 'dist-single/index.html';
const offline = 'dist-single/BioLab.html';
const output = 'dist-single/BioLab-artifact.html';
const src = readFileSync(input, 'utf8');
copyFileSync(input, offline);

let head = src.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
let body = src.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';

// skripty a styly nejdřív vyjmout – vložený kód obsahuje řetězce jako „<metalnessmap_fragment>“
// (shadery three.js), které by jinak hledání značek <meta>/<link> chybně zachytilo
const headScripts = head.match(/<script\b[\s\S]*?<\/script>/gi) ?? [];
for (const s of headScripts) head = head.replace(s, '');
const styles = head.match(/<style\b[\s\S]*?<\/style>/gi) ?? [];
for (const s of styles) head = head.replace(s, '');
const bodyScripts = body.match(/<script\b[\s\S]*?<\/script>/gi) ?? [];
for (const s of bodyScripts) body = body.replace(s, '');

const title = head.match(/<title>[\s\S]*?<\/title>/i)?.[0] ?? '<title>BioLab</title>';
const metas = (head.match(/<meta\b[^>]*>/gi) ?? []).filter((m) => !/charset|name="viewport"/i.test(m));
const links = (head.match(/<link\b[^>]*>/gi) ?? []).filter((l) => /fonts\.googleapis|fonts\.gstatic|rel="icon"/i.test(l));

const page = [title, ...metas, ...links, ...styles, body.trim(), ...headScripts, ...bodyScripts].join('\n');
writeFileSync(output, page);

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} kB`;
console.log(`Hotovo: ${offline} (${kb(offline)}) a ${output} (${kb(output)})`);
