import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const media = new URL('../public/media/', import.meta.url);
const read = path => readFileSync(new URL(path, media));
const manifest = JSON.parse(read('film/manifest.json'));
assert.equal(manifest.fps, 24);
assert.equal(manifest.chunk, 24);
assert.equal(typeof manifest.documentary, 'boolean');

const posters = [...new Set(manifest.shots.flatMap(chapter => chapter.map(([name]) => name))), 'night'];
for (const name of posters) assert.equal(read(`posters/${name}.webp`).toString('ascii', 8, 12), 'WEBP');
for (const name of ['sonic.m4a', 'land.wav', 'people.wav', 'spirit.wav', 'emblem.webp']) {
  assert.ok(statSync(new URL(name, media)).size > 0, name);
}

let frames = 0;
for (const variant of [720, 1080]) {
  for (const [shot, total] of [['mist', 38], ['valley', 72], ['floral', 56]]) {
    for (let section = 0; section * manifest.chunk < total; section++) {
      const pack = read(`film/${variant}/${shot}-${section}.kbh`);
      const count = pack.readUInt32LE(4);
      const start = 12 + count * 4;
      assert.equal(pack.toString('ascii', 0, 4), 'KBH1');
      assert.equal(count, Math.min(manifest.chunk, total - section * manifest.chunk));
      assert.equal(pack.readUInt32LE(8), 0);
      assert.equal(start + pack.readUInt32LE(8 + count * 4), pack.length);
      for (let position = 0; position < count; position++) {
        const from = start + pack.readUInt32LE(8 + position * 4);
        const to = start + pack.readUInt32LE(12 + position * 4);
        assert.ok(to > from + 12);
        assert.equal(pack.toString('ascii', from, from + 4), 'RIFF');
        assert.equal(pack.toString('ascii', from + 8, from + 12), 'WEBP');
        assert.equal(from + pack.readUInt32LE(from + 4) + 8, to);
        frames++;
      }
    }
  }
}
console.log(`Verified ${posters.length} posters and ${frames} packed WebP frames across two variants.`);
