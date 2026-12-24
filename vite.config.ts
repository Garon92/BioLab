import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

/** Jednosouborová verze nemá vedle sebe žádné soubory, odkazy na ně by jen hlásily chyby. */
const withoutSiteFiles = {
  name: 'biolab-single',
  transformIndexHtml: (html: string) => html.replace(/\s*<!-- přidání na plochu[^>]*-->|\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, ''),
};

// `npm run dev`          – vývojový server na http://localhost:5188
// `npm run build`        – běžný build do dist/ (dokončí ho scripts/build/finish.mjs)
// `npm run build:single` – jediný soběstačný HTML soubor do dist-single/
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    // jeden soubor si filmy a ikony pouští z webu, do složky vedle něj nepatří
    publicDir: single ? false : 'public',
    plugins: [react(), ...(single ? [withoutSiteFiles, viteSingleFile()] : [])],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5188, strictPort: true },
    build: {
      outDir: single ? 'dist-single' : 'dist',
      chunkSizeWarningLimit: 2000,
    },
  };
});
