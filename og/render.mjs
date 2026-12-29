// Serve the repo root on :4400, then: node og/render.mjs  →  og-video.mp4, og-image.jpg, og-preview.gif
import { createRequire } from 'node:module'; import { execFileSync, spawn } from 'node:child_process'; import { renameSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), d = new URL('.', import.meta.url).pathname, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('http://localhost:4400/og/og-video.html'); await p.waitForFunction('window.ok');
const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', d + 'v.tmp.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
let last; for (let i = 0; i < 480; i++) { await p.evaluate((t) => render(t), i / 60); last = await p.screenshot({ type: 'jpeg', quality: 92 }); if (!f.stdin.write(last)) await new Promise((r) => f.stdin.once('drain', r)); }
f.stdin.end(); await new Promise((r, x) => f.on('exit', (c) => c ? x(c) : r())); renameSync(d + 'v.tmp.mp4', d + 'og-video.mp4'); writeFileSync(d + 'og-image.jpg', last); await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', d + 'og-video.mp4', '-vf', 'fps=12,scale=600:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=32[p];[b][p]paletteuse=dither=none', d + 'og-preview.gif']);
