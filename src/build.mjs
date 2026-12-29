// node src/build.mjs  →  index.html, with the styles and script inlined
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import page, { PLANS } from './page.mjs';
const here = new URL('.', import.meta.url).pathname, esbuild = (f, ...a) => execFileSync('npx', ['--yes', 'esbuild@0.24.2', here + f, '--minify', ...a], { encoding: 'utf8', maxBuffer: 1e8 });
const js = esbuild('main.js', '--bundle', '--format=esm', `--define:PLANS=${JSON.stringify(PLANS)}`).replaceAll('</script', '<\\/script');
writeFileSync(here + '../index.html', page({ css: esbuild('style.css').trim(), js: js.trim() }));
console.log('index.html', Math.round(readFileSync(here + '../index.html').length / 1024) + ' KB');
