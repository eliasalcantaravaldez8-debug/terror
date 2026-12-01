// Gera dist/game.js (um único arquivo, funciona abrindo dist/index.html direto, sem servidor)
import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
copyFileSync('src/index.html', 'dist/index.html');
const opts = { entryPoints: ['src/main.js'], bundle: true, format: 'iife', outfile: 'dist/game.js', minify: true, target: ['es2019'], legalComments: 'eof', logLevel: 'info' };
if (process.argv.includes('--watch')) { const ctx = await esbuild.context(opts); await ctx.watch(); }
else await esbuild.build(opts);
// roteiro de dublagem + lista de áudios de voz presentes em dist/voz/
await import('./tools/vozes.mjs');
// modelos 3D externos (GLB) viram scripts com o arquivo em base64: assim carregam até abrindo o index.html direto (file://)
{ const { readFileSync, writeFileSync, mkdirSync, existsSync } = await import('node:fs');
  mkdirSync('dist/models', { recursive: true });
  const { readdirSync } = await import('node:fs');
  const list = [['supercarro', 'assets/supercarro.glb'], ...(existsSync('assets/people') ? readdirSync('assets/people').filter((f) => f.endsWith('.glb')).map((f) => [f.slice(0, -4), 'assets/people/' + f]) : [])];
  for (const [name, src] of list) { if (!existsSync(src)) continue;
    writeFileSync(`dist/models/${name}.js`, `window.__GLB=window.__GLB||{};window.__GLB[${JSON.stringify(name)}]=${JSON.stringify(readFileSync(src).toString('base64'))};`); } }
// créditos (licenças de modelos de terceiros) vão junto com o jogo
{ const { copyFileSync, existsSync } = await import('node:fs'); if (existsSync('CREDITOS.txt')) copyFileSync('CREDITOS.txt', 'dist/CREDITOS.txt'); }
