// Builds dist/makine-lab.html: one self-contained file (code, fonts and the MP4 muxer
// inside), so it opens offline from a phone or a computer.
// Needs esbuild and mp4-muxer@5.2.2 installed somewhere; point NODE_MODULES at that
// node_modules folder:  NODE_MODULES=/path/node_modules node standalone/build.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mods = process.env.NODE_MODULES || join(root, 'node_modules');
const esbuild = await import(pathToFileURL(join(mods, 'esbuild', 'lib', 'main.js')).href);

const out = await esbuild.build({
  entryPoints: [join(root, 'standalone', 'lab-app.js')],
  bundle: true, format: 'esm', minify: true, write: false, target: 'es2022',
  nodePaths: [mods], legalComments: 'none',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const font = (file, family, range) => `@font-face{font-family:"${family}";font-weight:800;src:url(data:font/woff2;base64,${readFileSync(join(root, 'fonts', file)).toString('base64')}) format("woff2");unicode-range:${range}}`;
const fonts = [
  font('baloo2-800.woff2', 'Baloo 2', 'U+0000-00FF,U+2000-206F'), font('baloo2-800-ext.woff2', 'Baloo 2', 'U+0100-024F'),
  font('rubik-800.woff2', 'Rubik', 'U+0000-00FF,U+2000-206F'), font('rubik-800-ext.woff2', 'Rubik', 'U+0100-024F'),
].join('\n');

const html = readFileSync(join(root, 'standalone', 'lab.html'), 'utf8')
  .replace('/*FONTS*/', () => fonts)
  .replace('<!--APP-->', () => `<script type="module">${js}</script>`);
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'makine-lab.html'), html);
console.log('dist/makine-lab.html', (html.length / 1024).toFixed(0), 'KB');
