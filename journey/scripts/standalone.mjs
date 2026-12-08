import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';

const root = resolve('dist');
const output = process.argv[2];
assert.ok(output, 'Provide the path of the standalone HTML file');
const read = path => readFileSync(join(root, path));
const types = {
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav',
  '.m4a': 'audio/mp4', '.kbh': 'application/octet-stream',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.js': 'text/javascript',
};

function tree(base, dir = '') {
  return readdirSync(join(base, dir), { withFileTypes: true }).flatMap(item => {
    const child = join(dir, item.name);
    return item.isDirectory() ? tree(base, child) : [child];
  });
}

function dataUrl(path) {
  const type = types[extname(path)];
  assert.ok(type, `Unknown media type for ${path}`);
  return `data:${type};base64,${read(path).toString('base64')}`;
}

const files = tree(join(root, 'media')).filter(path => types[extname(path)]);
const media = Object.fromEntries(files.map(path => [path, [types[extname(path)], read(join('media', path)).toString('base64')]]));
let html = read('index.html').toString();
const script = /<script type="module" crossorigin src="(.+?)"><\/script>/;
const css = /<link rel="stylesheet" crossorigin href="(.+?)">/;
const main = html.match(script)?.[1];
const stylesheet = html.match(css)?.[1];
assert.ok(main && stylesheet);
const sources = read(main).toString().replace(/\bfrom"\.\/([^"]+\.js)"/g, (_, file) => `from"${dataUrl(join(dirname(main), file))}"`);
const style = read(stylesheet).toString().replace(/url\(\.\/([^()]+\.(?:woff2?))\)/g, (_, file) => `url(${dataUrl(join(dirname(stylesheet), file))})`);
const licenses = tree(join(root, 'licenses')).map(path => `${basename(path)}\n${read(join('licenses', path))}`).join('\n\n');
assert.ok(!sources.includes('</script'));
html = html
  .replace(/\s*<link rel="modulepreload"[^>]+>/g, '')
  .replace(/\s*<meta property="og:image"[^>]+>/, '')
  .replace('./media/favicon.png', dataUrl('media/favicon.png'))
  .replace(css, () => `<style>${style}</style>`)
  .replace(script, () => `<!--\n${licenses}\n-->
    <script id="kohima-media" type="application/json">${JSON.stringify(media)}</script>
    <script>
      (() => {
        const media = JSON.parse(document.getElementById('kohima-media').textContent);
        const urls = new Map();
        window.kohimaMedia = (path) => {
          if (urls.has(path)) return urls.get(path);
          if (!media[path]) return undefined;
          const [type, encoded] = media[path];
          const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), byte => byte.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type }));
          urls.set(path, url);
          return url;
        };
      })();
    </script>
    <script type="module">${sources}</script>`);
writeFileSync(output, html);
console.log(`Standalone browser build written to ${output}`);
