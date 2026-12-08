import { asset, chapterAt, clamp, ease, getChapter, RETURN } from './story';

const FPS = 24;
const CHUNK = 24;
type FramePack = { bytes: ArrayBuffer; offsets: number[]; data: number };

function parse(bytes: ArrayBuffer): FramePack {
  const view = new DataView(bytes);
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x4b424831) throw new Error('Invalid film pack');
  const count = view.getUint32(4, true);
  const data = 12 + count * 4;
  if (count < 1 || count > CHUNK || data > bytes.byteLength) throw new Error('Invalid frame table');
  const offsets = Array.from({ length: count + 1 }, (_, i) => view.getUint32(8 + i * 4, true));
  if (offsets[0] !== 0 || offsets.at(-1) !== bytes.byteLength - data ||
    offsets.some((offset, index) => index > 0 && offset <= (offsets[index - 1] ?? 0))) {
    throw new Error('Invalid film offsets');
  }
  return { bytes, offsets, data };
}

export function loadImage(path: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Cannot load ${path}`));
    image.src = asset(path);
  });
}

export class Film {
  private context: CanvasRenderingContext2D;
  private packs = new Map<string, Promise<FramePack>>();
  private posters = new Map<string, HTMLImageElement>();
  private requests = new AbortController();
  private format: string;
  private desired = '';
  private drawn = '';
  private requested = '';
  private displayedShot = '';
  private stillFrame = -1;
  private unavailable = new Set<string>();
  private busy = false;
  private disposed = false;
  onFrame: () => void = () => {};

  constructor(public readonly canvas: HTMLCanvasElement, hd: boolean) {
    this.context = canvas.getContext('2d', { alpha: false })!;
    canvas.width = hd ? 1920 : 1280;
    canvas.height = hd ? 1080 : 720;
    this.format = hd ? '1080' : '720';
  }

  async prime(onProgress: (value: number) => void) {
    const labels = ['city', 'night', 'mist', 'valley', 'valley-trail', 'floral', 'khonoma', 'weaving', 'city-close', 'kisama', 'rengma', 'cemetery', 'city-street', 'dusk'];
    let loaded = 0;
    await Promise.allSettled(labels.map(async label => {
      try {
        this.posters.set(label, await loadImage(`posters/${label}.webp`));
      } finally {
        onProgress(++loaded / labels.length);
      }
    }));
    if (!this.disposed && this.posters.has('city')) this.drawPoster('city', true);
  }

  dispose() {
    this.disposed = true;
    this.requests.abort();
    this.packs.clear();
  }

  private pack(label: string, index: number) {
    const key = `${label}-${index}`;
    const existing = this.packs.get(key);
    if (existing) return existing;
    const pending = fetch(asset(`film/${this.format}/${key}.kbh`), { signal: this.requests.signal })
      .then(response => {
        if (!response.ok) throw new Error('Film pack unavailable');
        return response.arrayBuffer();
      })
      .then(parse);
    this.packs.set(key, pending);
    // Keep the current vicinity warm without accumulating the whole film in memory.
    if (this.packs.size > 10) {
      const earliest = this.packs.keys().next().value;
      if (earliest) this.packs.delete(earliest);
    }
    return pending;
  }

  private draw(image: CanvasImageSource) {
    this.context.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
    this.onFrame();
  }

  private drawPoster(label: string, force = false) {
    const image = this.posters.get(label);
    if (!image || (!force && this.displayedShot === label)) return;
    this.draw(image);
    this.displayedShot = label;
  }

  update(t: number, reduced: boolean) {
    const chapterIndex = getChapter(t);
    const chapter = chapterAt(chapterIndex);
    if (t < chapterAt(0).start || t >= RETURN) {
      this.desired = '';
      this.requested = '';
      this.drawn = '';
      this.stillFrame = -1;
      if (t >= 55.18) this.blendGallery(ease(55.18, 60.68, t));
      else this.drawPoster(t < chapterAt(0).start ? 'city' : 'night', this.displayedShot === 'reset');
      return;
    }
    const count = chapter.shots.reduce((sum, [, frames]) => sum + frames, 0);
    const frame = clamp(Math.floor((t - chapter.start) * FPS + 0.0001), 0, count - 1);
    let remaining = frame;
    let label: string = chapter.shots[0][0];
    let shotLength: number = chapter.shots[0][1];
    for (const [name, length] of chapter.shots) {
      label = name;
      shotLength = length;
      if (remaining < length) break;
      remaining -= length;
    }
    if (reduced || !['mist', 'valley', 'floral'].includes(label)) {
      this.desired = '';
      this.requested = '';
      this.drawn = '';
      if (reduced) this.drawPoster(label);
      else if (this.displayedShot !== label || this.stillFrame !== remaining) {
        this.animateStill(label, remaining, shotLength);
      }
      return;
    }
    this.stillFrame = -1;
    this.drawPoster(label);
    this.desired = `${label}:${remaining}`;
    if (this.busy || this.drawn === this.desired || this.requested === this.desired) return;
    if (this.unavailable.has(`${label}-${Math.floor(remaining / CHUNK)}`)) return;
    this.requested = this.desired;
    void this.decode(remaining, shotLength, label, this.desired);
  }

  private animateStill(label: string, frame: number, count: number) {
    const image = this.posters.get(label);
    if (!image) return;
    const phase = ease(0, count - 1, frame);
    if (label === 'dusk') {
      const night = this.posters.get('night');
      this.draw(image);
      if (night) {
        this.context.globalAlpha = phase;
        this.draw(night);
        this.context.globalAlpha = 1;
      }
    } else {
      const scale = 1 + 0.063 * phase;
      const w = image.width / scale;
      const h = image.height / scale;
      const drift = Math.sin(phase * Math.PI / 2);
      this.context.drawImage(image, (image.width - w) * (0.5 + 0.16 * drift), (image.height - h) / 2,
        w, h, 0, 0, this.canvas.width, this.canvas.height);
      this.onFrame();
    }
    this.displayedShot = label;
    this.stillFrame = frame;
  }

  private blendGallery(morning: number) {
    const night = this.posters.get('night');
    const city = this.posters.get('city');
    if (!night || !city) return;
    this.draw(night);
    this.context.globalAlpha = morning;
    this.draw(city);
    this.context.globalAlpha = 1;
    this.displayedShot = 'reset';
  }

  private async decode(frame: number, count: number, label: string, key: string) {
    this.busy = true;
    const section = Math.floor(frame / CHUNK);
    const offset = frame % CHUNK;
    try {
      const pending = this.pack(label, section);
      if (section + 1 < Math.ceil(count / CHUNK)) void this.pack(label, section + 1).catch(() => {});
      const pack = await pending;
      const from = pack.offsets[offset];
      const to = pack.offsets[offset + 1];
      if (from === undefined || to === undefined || this.desired !== key || this.disposed) return;
      const blob = new Blob([pack.bytes.slice(pack.data + from, pack.data + to)], { type: 'image/webp' });
      const bitmap = await createImageBitmap(blob);
      if (this.desired === key && !this.disposed) {
        this.draw(bitmap);
        this.displayedShot = label;
        this.drawn = key;
      }
      bitmap.close();
    } catch {
      this.unavailable.add(`${label}-${section}`);
    } finally {
      this.busy = false;
      if (this.requested === key && this.drawn !== key) this.requested = '';
    }
  }
}
