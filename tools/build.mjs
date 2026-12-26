// 打包 src → assets/js，並依內容雜湊更新 service worker 版本
import { build } from 'esbuild'; import { createHash } from 'node:crypto'; import { readdir, readFile, writeFile, rm, mkdir, copyFile } from 'node:fs/promises'; import { join } from 'node:path';
await mkdir('assets/js', { recursive: true });
const r = await build({ entryPoints: ['src/main.js'], outdir: 'assets/js', bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', chunkNames: 'c-[name]-[hash]', legalComments: 'none', metafile: true, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'info' });
const made = new Set(Object.keys(r.metafile.outputs).map(f => f.split('/').pop())); for (const f of await readdir('assets/js')) if (!made.has(f)) await rm('assets/js/' + f, { force: true });
await copyFile('node_modules/maplibre-gl/dist/maplibre-gl.css', 'css/maplibre-gl.css');
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name).replaceAll('\\', '/')]))).flat();
const files = ['index.html', 'manifest.webmanifest', ...(await walk('assets')), ...(await walk('css')), ...(await walk('fonts')).filter(f => f.endsWith('.woff2')), ...(await walk('icons')).filter(f => !f.includes('og.'))].sort(), h = createHash('sha256'); for (const f of files) h.update(f).update(await readFile(f).catch(() => ''));
const heavy = files.filter(f => /maplibre/.test(f)); const core = files.filter(f => !heavy.includes(f)); const v = h.digest('hex').slice(0, 10); await writeFile('sw.js', (await readFile('tools/sw.template.js', 'utf8')).replace('__VERSION__', v).replace('__FILES__', JSON.stringify(core))); console.log('sw', v, core.length, 'files');
