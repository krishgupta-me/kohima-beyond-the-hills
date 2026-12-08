import * as T from 'three';
import { clamp, DIVE, ease, END, FINALE, RESET, RETURN } from './story';

const WIDTH = 8.1;
const HEIGHT = WIDTH * 9 / 16;
const ART_Y = 3.42;

export function cameraProgress(t: number) {
  if (t < DIVE) return ease(0.4, DIVE, t);
  if (t < RETURN) return 1;
  return 1 - ease(RETURN, FINALE, t);
}

export function evening(t: number) {
  return t < RESET ? ease(37.5, RETURN, t) : 1 - ease(RESET, END, t);
}

const quality = [2, 1.65, 1.4, 1.2, 1, 0.84, 0.7];

function seeded(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function stoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const cx = canvas.getContext('2d')!;
  const rand = seeded(31);
  cx.fillStyle = '#5a514c';
  cx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11500; i++) {
    const shade = Math.floor(55 + rand() * 95);
    cx.fillStyle = `rgba(${shade},${shade - 3},${shade - 8},0.22)`;
    cx.fillRect(rand() * 512, rand() * 512, rand() * 17 + 1, rand() * 2 + 1);
  }
  for (let vein = 0; vein < 19; vein++) {
    cx.beginPath();
    const y = rand() * 700 - 120;
    cx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 8) {
      cx.lineTo(x, y + x * 0.32 + Math.sin(x / 61 + vein) * 21 + rand() * 4);
    }
    cx.strokeStyle = vein % 3 === 0 ? 'rgba(196,172,142,.19)' : 'rgba(18,17,20,.31)';
    cx.lineWidth = 0.45 + rand() * 1.5;
    cx.stroke();
  }
  cx.strokeStyle = '#2a2624';
  cx.lineWidth = 3;
  cx.strokeRect(1, 1, 510, 510);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

export class Gallery {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(40, 1, 0.04, 80);
  private texture: T.CanvasTexture;
  private key: T.SpotLight;
  private fill: T.HemisphereLight;
  private haze: T.FogExp2;
  private dust: T.Points<T.BufferGeometry, T.PointsMaterial>;
  private edge: T.MeshBasicMaterial;
  private floorReflection: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private level: number;
  private width = 1;
  private height = 1;
  private started = 0;
  private slowFrames = 0;
  private sampleCount = 0;
  private active = true;
  private last = 0;
  private manualQuality: boolean;
  time = 0;

  constructor(
    canvas: HTMLCanvasElement,
    film: HTMLCanvasElement,
    private reduced: boolean,
    private onLoss: () => void,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false,
    });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.13;
    const forced = new URLSearchParams(location.search).get('q');
    this.manualQuality = forced !== null && /^[0-6]$/.test(forced);
    this.level = this.manualQuality ? Number(forced) : innerWidth < 760 ? 4 : 2;
    this.scene.background = new T.Color('#171311');
    this.haze = new T.FogExp2('#251e19', 0.026);
    this.scene.fog = this.haze;

    this.texture = new T.CanvasTexture(film);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = T.LinearFilter;

    const stone = stoneTexture();
    const floorMap = stone.clone();
    floorMap.repeat.set(16, 24);
    const wallMap = stone.clone();
    wallMap.repeat.set(5, 2);
    const box = new T.BoxGeometry(1, 1, 1);
    const material = (color: string, roughness: number, metalness = 0, map?: T.Texture) =>
      new T.MeshStandardMaterial({ color, roughness, metalness, map });
    const wall = material('#897464', 0.91, 0, wallMap);
    const plinth = material('#66584a', 0.7, 0.13, stone);
    const rib = material('#87776b', 0.76, 0.08, stone);
    const copper = material('#986742', 0.40, 0.59);
    const bronze = material('#3f2a20', 0.49, 0.41);
    const velvet = material('#2b221e', 0.98);
    const floor = material('#9d8b7a', 0.37, 0.18, floorMap);
    const ceiling = material('#41362e', 0.86);

    const block = (x: number, y: number, z: number, w: number, h: number, d: number, paint: T.Material) => {
      const mesh = new T.Mesh(box, paint);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      this.scene.add(mesh);
      return mesh;
    };

    block(0, -0.1, 11, 32, 0.2, 48, floor);
    block(0, 8.3, 11, 29, 0.34, 42, ceiling);
    block(0, 4, -0.92, 30, 9, 0.6, wall);
    block(0, 0.29, -0.55, 30, 0.58, 0.33, plinth);
    block(0, 0.62, -0.45, 30, 0.08, 0.24, bronze);
    block(0, 7.1, -0.64, 30, 0.14, 0.3, copper);
    block(0, 7.37, -0.65, 30, 0.38, 0.45, plinth);

    for (const side of [-1, 1]) {
      block(side * 11.7, 4.1, 13, 0.7, 8.5, 30, wall);
      for (let index = 0; index < 5; index++) {
        const x = side * (5.35 + index * 0.97);
        block(x, 4.1, -0.34 + index * 0.17, 0.4, 8.15, 0.8, rib);
        block(x, 0.27, 0.04 + index * 0.17, 0.66, 0.54, 1.13, plinth);
        block(x, 6.9, 0.06 + index * 0.17, 0.54, 0.12, 0.98, bronze);
        block(x, 7.1, 0.06 + index * 0.17, 0.48, 0.045, 0.98, copper);
      }
      for (const z of [4.4, 9.7, 15]) {
        const x = side * 9.8;
        block(x, 4.1, z, 0.86, 8.15, 0.62, rib);
        block(x, 0.31, z, 1.12, 0.62, 0.85, plinth);
        block(x, 7.42, z, 1.1, 0.21, 0.85, bronze);
        block(x - side * 0.46, 3.9, z, 0.034, 3.2, 0.032, copper);
        block(0, 8.03, z, 20.1, 0.25, 0.22, rib);
      }
      block(side * 5.05, 0.003, 11, 0.022, 0.008, 30, bronze);
      block(side * 5.37, 0.004, 11, 0.014, 0.008, 30, copper);
    }

    block(0, ART_Y, -0.15, WIDTH + 0.84, HEIGHT + 0.63, 0.56, velvet);
    this.edge = new T.MeshBasicMaterial({ color: '#ca9361', transparent: true, opacity: 0.38 });
    function frame(z: number, w: number, h: number, lip: number, paint: T.Material) {
      block(0, ART_Y + h / 2, z, w + lip, lip, 0.11, paint);
      block(0, ART_Y - h / 2, z, w + lip, lip, 0.11, paint);
      block(w / 2, ART_Y, z, lip, h, 0.11, paint);
      block(-w / 2, ART_Y, z, lip, h, 0.11, paint);
    }
    frame(0.10, WIDTH + 0.36, HEIGHT + 0.37, 0.085, bronze);
    frame(0.18, WIDTH + 0.29, HEIGHT + 0.27, 0.061, copper);
    frame(0.25, WIDTH + 0.15, HEIGHT + 0.14, 0.053, bronze);
    frame(0.30, WIDTH + 0.056, HEIGHT + 0.055, 0.025, this.edge);
    const picture = new T.Mesh(new T.PlaneGeometry(WIDTH, HEIGHT),
      new T.MeshBasicMaterial({ map: this.texture, toneMapped: false, fog: false }));
    picture.position.set(0, ART_Y, 0.37);
    this.scene.add(picture);

    this.floorReflection = new T.Mesh(new T.PlaneGeometry(WIDTH * 1.1, 7),
      new T.MeshBasicMaterial({
        map: this.texture, transparent: true, opacity: 0.064, depthWrite: false,
        blending: T.AdditiveBlending, color: '#b4a499',
      }));
    this.floorReflection.rotation.x = -Math.PI / 2;
    this.floorReflection.position.set(0, 0.009, 4);
    this.scene.add(this.floorReflection);

    const barrier = new T.CylinderGeometry(0.039, 0.056, 0.91, 14);
    for (const x of [-4.2, 4.2]) {
      const stanchion = new T.Mesh(barrier, copper);
      stanchion.position.set(x, 0.45, 3.2);
      this.scene.add(stanchion);
      block(x, 0.045, 3.2, 0.24, 0.09, 0.24, bronze);
    }
    const rope = new T.CatmullRomCurve3([
      new T.Vector3(-4.2, 0.79, 3.2), new T.Vector3(-2, 0.64, 3.23),
      new T.Vector3(0, 0.59, 3.25), new T.Vector3(2, 0.64, 3.23), new T.Vector3(4.2, 0.79, 3.2),
    ]);
    this.scene.add(new T.Mesh(new T.TubeGeometry(rope, 36, 0.019, 6, false), bronze));

    this.fill = new T.HemisphereLight('#fee0bd', '#65524c', 1.5);
    this.scene.add(this.fill);
    this.key = new T.SpotLight('#ffddad', 275, 35, 0.59, 0.9, 1.75);
    this.key.position.set(0, 6.4, 7.7);
    this.key.target.position.set(0, 3.0, -0.3);
    this.scene.add(this.key, this.key.target);
    const sideLight = new T.PointLight('#d0a67c', 52, 26, 1.4);
    sideLight.position.set(-6.3, 4.3, 10.9);
    this.scene.add(sideLight);
    const rimLight = new T.PointLight('#d3a47f', 37, 21, 1.6);
    rimLight.position.set(8.2, 3.4, 8.2);
    this.scene.add(rimLight);

    const random = seeded(19);
    const dustGeometry = new T.BufferGeometry();
    const origins = Array.from({ length: 330 }, () => [(random() - 0.5) * 20, 0.45 + random() * 7, 0.9 + random() * 21]).flat();
    dustGeometry.setAttribute('position', new T.Float32BufferAttribute(origins, 3));
    const hazeCanvas = document.createElement('canvas');
    hazeCanvas.width = hazeCanvas.height = 32;
    const hx = hazeCanvas.getContext('2d')!;
    const glow = hx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'white');
    glow.addColorStop(0.25, 'rgba(245,227,204,.48)');
    glow.addColorStop(1, 'transparent');
    hx.fillStyle = glow;
    hx.fillRect(0, 0, 32, 32);
    this.dust = new T.Points(dustGeometry, new T.PointsMaterial({
      color: '#e6c49e', size: 0.10, map: new T.CanvasTexture(hazeCanvas),
      transparent: true, depthWrite: false, opacity: 0.5, blending: T.AdditiveBlending,
    }));
    this.scene.add(this.dust);
    canvas.addEventListener('webglcontextlost', this.contextLoss);
    this.size();
    this.renderer.setAnimationLoop(this.render);
  }

  markFrame = () => { this.texture.needsUpdate = true; };

  private contextLoss = (event: Event) => {
    event.preventDefault();
    this.active = false;
    this.onLoss();
  };

  size = () => {
    this.width = this.renderer.domElement.clientWidth || innerWidth;
    this.height = this.renderer.domElement.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, quality[this.level] ?? 1));
    this.renderer.setSize(this.width, this.height, false);
  };

  dispose() {
    this.active = false;
    this.renderer.setAnimationLoop(null);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLoss);
    const geometries = new Set<T.BufferGeometry>();
    const materials = new Set<T.Material>();
    const textures = new Set<T.Texture>();
    this.scene.traverse(object => {
      if (object instanceof T.Mesh || object instanceof T.Points) {
        geometries.add(object.geometry);
        const paints = Array.isArray(object.material) ? object.material as T.Material[] : [object.material as T.Material];
        for (const paint of paints) {
          materials.add(paint);
          if ('map' in paint && paint.map instanceof T.Texture) textures.add(paint.map);
        }
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(paint => paint.dispose());
    textures.forEach(texture => texture.dispose());
    this.renderer.dispose();
  }

  private render = (stamp: number) => {
    if (!this.active || this.reduced || document.hidden) return;
    const interval = stamp - this.last;
    this.last = stamp;
    if (!this.started) this.started = stamp;
    const flight = cameraProgress(this.time);
    if (!this.manualQuality && stamp - this.started > 2200 && flight < 0.83) {
      if (interval > 24 && interval < 130) this.slowFrames++;
      this.sampleCount++;
      if (this.sampleCount >= 48) {
        if (this.slowFrames > 29 && this.level < quality.length - 1) {
          this.level++;
          this.size();
        }
        this.sampleCount = 0;
        this.slowFrames = 0;
      }
    }

    const aspect = this.width / this.height;
    const mobile = aspect < 0.91;
    const lens = mobile ? 48 : 40;
    const half = Math.tan(T.MathUtils.degToRad(lens / 2));
    const far = mobile ? WIDTH / (aspect * half * 1.64) : Math.max(13.9, WIDTH / (aspect * half * 1.31));
    const near = Math.min(HEIGHT / 2, WIDTH / (2 * aspect)) / half * 0.996;
    const settle = ease(0.72, 1, flight);
    const focalY = ART_Y - 0.48 * (1 - flight);
    const shiftX = mobile ? 0 : -this.width * 0.105 * (1 - ease(0, 0.9, flight));
    const shiftY = mobile ? this.height * 0.073 * (1 - flight) : this.height * 0.087 * (1 - flight);
    this.camera.fov = lens;
    this.camera.setViewOffset(this.width, this.height, shiftX, shiftY, this.width, this.height);
    this.camera.position.set(0, focalY, 0.37 + T.MathUtils.lerp(far, near, flight));
    this.camera.lookAt(0, focalY + 0.31 * (1 - flight), 0.36);

    const dark = evening(this.time);
    this.fill.intensity = 2.16 - dark * 1.24;
    this.key.intensity = 275 - dark * 124;
    this.key.color.setRGB(1 - dark * 0.27, 0.71 - dark * 0.02, 0.43 + dark * 0.24);
    this.haze.density = 0.024 + dark * 0.010;
    this.edge.opacity = 0.44 + 0.42 * Math.sin(Math.PI * clamp(flight));
    this.floorReflection.material.opacity = 0.063 - dark * 0.035;
    this.dust.position.set(Math.sin(stamp * 0.00024) * 0.18, Math.sin(stamp * 0.00018) * 0.13, 0);
    this.dust.material.opacity = (0.52 - this.level * 0.038) * (1 - settle);
    this.renderer.render(this.scene, this.camera);
  };
}
