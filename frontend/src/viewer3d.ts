import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Theme, VehicleType } from './types.js';

export const MODEL_URLS: Record<VehicleType, string> = {
  cars: 'models/car.glb',
  motorcycles: 'models/moto.glb',
  trucks: 'models/truck.glb',
};

const TARGET_LENGTH: Record<VehicleType, number> = { cars: 4.8, motorcycles: 3.2, trucks: 4.9 };

export const MODEL_CREDITS: Record<VehicleType, string> = {
  cars: 'Modelo 3D: "Car Concept", Khronos Group, CC BY 4.0',
  motorcycles: 'Modelo 3D: Kenney (kenney.nl), MIT',
  trucks: 'Modelo 3D: Kenney (kenney.nl), CC0',
};

const INTRO_MS = 700;

interface CachedModel {
  object: THREE.Object3D;
  fromFile: boolean;
}
const MAX_HEIGHT = 2.2;

export interface Viewer3DOptions {

  onReady?: () => void;

  onCredit?: (credit: string | null) => void;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Viewer3D {
  private readonly canvas: HTMLCanvasElement;
  private readonly onReady: (() => void) | undefined;
  private readonly onCredit: ((credit: string | null) => void) | undefined;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly root: THREE.Group;
  private readonly clock = new THREE.Clock();
  private readonly cache = new Map<VehicleType, CachedModel>();
  private readonly failed = new Set<string>();
  private loader: GLTFLoader | null = null;
  private current: THREE.Object3D | null = null;
  private currentType: VehicleType | null = null;
  private visible = true;
  private introStart = 0;

  private discMat!: THREE.MeshStandardMaterial;
  private ringMat!: THREE.MeshBasicMaterial;
  private glowMat!: THREE.MeshBasicMaterial;
  private lineMat!: THREE.MeshBasicMaterial;

  constructor(canvas: HTMLCanvasElement, { onReady, onCredit }: Viewer3DOptions = {}) {
    this.canvas = canvas;
    this.onReady = onReady;
    this.onCredit = onCredit;

    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = (this.scene = new THREE.Scene());
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100);
    this.camera.position.set(6.4, 2.5, 7.2);

    const controls = (this.controls = new OrbitControls(this.camera, canvas));
    controls.target.set(0, 0.75, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 14;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.autoRotate = !reducedMotion();
    controls.autoRotateSpeed = 0.9;
    controls.addEventListener('start', () => { controls.autoRotate = false; });

    scene.add(new THREE.HemisphereLight(0xf2efe9, 0x1a1a18, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -5;
    key.shadow.camera.right = key.shadow.camera.top = 5;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xd8ccb6, 1.2);
    rim.position.set(-6, 3, -5);
    scene.add(rim);

    this.buildStage();

    this.root = new THREE.Group();
    scene.add(this.root);

    const container = canvas.parentElement ?? canvas;
    new ResizeObserver(() => this.resize()).observe(container);
    new IntersectionObserver(([e]) => { this.visible = e?.isIntersecting ?? true; }).observe(canvas);
    this.resize();
    renderer.setAnimationLoop(() => this.tick());
  }

  private buildStage(): void {
    const g = new THREE.Group();

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: 0.45 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    shadow.receiveShadow = true;
    g.add(shadow);

    this.discMat = new THREE.MeshStandardMaterial({ color: 0x161614, metalness: 0, roughness: 0.85, envMapIntensity: 0.25 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.25, 0.06, 96), this.discMat);
    disc.position.y = -0.03;
    disc.receiveShadow = true;
    g.add(disc);

    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xd8ccb6, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.018, 8, 160), this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.005;
    g.add(ring);

    const glowMat = new THREE.MeshBasicMaterial({ color: 0xd8ccb6, transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false });
    const glow = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.7, 96), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.004;
    g.add(glow);
    this.glowMat = glowMat;

    this.lineMat = new THREE.MeshBasicMaterial({ color: 0x3a3a36, transparent: true, opacity: 0.5, toneMapped: false });
    const lines = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * 0.85 + (i / 13) * Math.PI * 0.7;
      const r = 8 + (i % 3) * 0.6;
      const h = 2 + ((i * 37) % 5) * 0.5;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.025, h), this.lineMat);
      m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
      m.lookAt(0, h / 2, 0);
      lines.add(m);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), this.lineMat);
      cap.position.set(m.position.x, h, m.position.z);
      cap.lookAt(0, h, 0);
      lines.add(cap);
    }
    g.add(lines);
    this.scene.add(g);
  }

  setTheme(theme: Theme): void {
    const light = theme === 'light';
    this.discMat.color.set(light ? 0xe9e5dd : 0x161614);
    this.discMat.envMapIntensity = light ? 0.6 : 0.25;
    this.ringMat.color.set(light ? 0x8d8a83 : 0xd8ccb6);
    this.lineMat.color.set(light ? 0xd6d2c8 : 0x3a3a36);
    this.glowMat.color.set(light ? 0x121212 : 0xd8ccb6);
    this.glowMat.opacity = light ? 0.04 : 0.08;
  }

  async show(type: VehicleType): Promise<void> {
    if (this.currentType === type) return;
    this.currentType = type;
    const { object, fromFile } = await this.getModel(type);
    if (this.currentType !== type) return;
    this.root.clear();
    this.current = object.clone(true);
    this.root.add(this.current);
    this.introStart = reducedMotion() ? 0 : performance.now();
    this.controls.autoRotate = !reducedMotion();
    this.onCredit?.(fromFile ? MODEL_CREDITS[type] : null);
    this.onReady?.();
  }

  private async getModel(type: VehicleType): Promise<CachedModel> {
    const hit = this.cache.get(type);
    if (hit) return hit;
    let obj: THREE.Object3D | null = null;
    const url = MODEL_URLS[type];
    if (url && !this.failed.has(url)) {
      try { obj = await this.loadGLB(url); } catch { this.failed.add(url); }
    }
    const fromFile = obj !== null;
    const object = normalize(obj ?? buildProcedural(type), TARGET_LENGTH[type]);
    object.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const entry: CachedModel = { object, fromFile };
    this.cache.set(type, entry);
    return entry;
  }

  private async loadGLB(url: string): Promise<THREE.Object3D> {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) throw new Error('sem modelo');
    if (!this.loader) {
      const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      this.loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
    }
    const gltf = await this.loader.loadAsync(url);
    return gltf.scene;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement ?? this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    this.camera.zoom = Math.min(1, (w / h) / 2.4 + 0.12);
    this.camera.updateProjectionMatrix();
  }

  private tick(): void {
    if (!this.visible || document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    if (this.current && this.introStart) {
      const p = Math.min(1, (performance.now() - this.introStart) / INTRO_MS);
      if (p >= 1) this.introStart = 0;
      const e = 1 - Math.pow(1 - p, 3);
      this.current.position.y = (1 - e) * 0.6;
      this.current.rotation.y = (1 - e) * -0.6;
      this.current.scale.setScalar(Number(this.current.userData.baseScale ?? 1) * (0.92 + 0.08 * e));
    }
    this.glowMat.opacity = (this.discMat.color.r > 0.5 ? 0.04 : 0.07) + Math.sin(t * 1.2) * 0.02;

    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  renderOnce(): void { this.controls.update(); this.renderer.render(this.scene, this.camera); }
}

function normalize(obj: THREE.Object3D, targetLength: number): THREE.Group {

  obj.updateMatrixWorld(true);
  let size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  if (size.z > size.x * 1.2) { obj.rotation.y += Math.PI / 2; obj.updateMatrixWorld(true); }

  const box = new THREE.Box3().setFromObject(obj);
  size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));

  const inner = new THREE.Group();
  inner.add(obj);
  inner.scale.setScalar(Math.min(targetLength / Math.max(size.x, size.z), MAX_HEIGHT / size.y));

  const wrapper = new THREE.Group();
  wrapper.add(inner);
  wrapper.userData.baseScale = 1;
  return wrapper;
}

type Materials = ReturnType<typeof materials>;
type Vec3 = [number, number, number];

function materials() {
  return {
    body: new THREE.MeshPhysicalMaterial({ color: 0x5d6468, metalness: 0.55, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1f24, metalness: 0.3, roughness: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0d1626, metalness: 0.2, roughness: 0.05, transmission: 0, clearcoat: 1 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.8, roughness: 0.35 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xcfd6df, metalness: 1, roughness: 0.15 }),
    light: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf2ff, emissiveIntensity: 2.2 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 1.2 }),
    cargo: new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 0.1, roughness: 0.55 }),
  };
}

const box = (w: number, h: number, d: number, mat: THREE.Material, r = 0.04) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat);
function at<T extends THREE.Object3D>(obj: T, x: number, y: number, z: number): T {
  obj.position.set(x, y, z);
  return obj;
}

function wheel(M: Materials, radius: number, width: number, offroad = false): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 40, 1), M.tire);
  tire.rotation.x = Math.PI / 2;
  g.add(tire);
  if (offroad) {

    const lug = new THREE.BoxGeometry(radius * 0.14, radius * 0.08, width * 0.9);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const m = new THREE.Mesh(lug, M.tire);
      m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      m.rotation.z = a;
      g.add(m);
    }
  }
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width * 1.02, 24), M.rim);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width * 1.08, 12), M.chrome);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

function tube(M: Materials, from: Vec3, to: Vec3, r = 0.035, mat: THREE.Material = M.dark): THREE.Mesh {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

function buildPickup(): THREE.Group {
  const M = materials();
  const g = new THREE.Group();
  const W = 1.9;

  g.add(at(box(4.3, 0.6, W, M.body, 0.08), 0, 0.85, 0));
  g.add(at(box(1.35, 0.32, W - 0.05, M.body, 0.06), 1.45, 1.28, 0));
  g.add(at(box(1.55, 0.8, W - 0.1, M.body, 0.06), 0.1, 1.55, 0));
  g.add(at(box(1.5, 0.05, W - 0.06, M.dark, 0.02), 0.1, 1.97, 0));

  const ws = at(box(0.06, 0.52, W - 0.3, M.glass, 0.02), 0.89, 1.62, 0);
  ws.rotation.z = -0.12;
  g.add(ws);
  for (const z of [1, -1]) {
    g.add(at(box(0.6, 0.45, 0.04, M.glass, 0.02), 0.45, 1.64, z * (W / 2 - 0.04)));
    g.add(at(box(0.55, 0.45, 0.04, M.glass, 0.02), -0.25, 1.64, z * (W / 2 - 0.04)));
    g.add(at(box(0.04, 0.6, 0.06, M.dark), 0.1, 1.62, z * (W / 2 - 0.035)));

    g.add(at(box(1.55, 0.38, 0.07, M.body, 0.03), -1.38, 1.33, z * (W / 2 - 0.04)));

    for (const x of [1.42, -1.42]) g.add(at(box(1.05, 0.14, 0.2, M.dark, 0.05), x, 1.12, z * (W / 2 + 0.04)));

    g.add(at(box(1.2, 0.06, 0.18, M.dark, 0.02), 0.1, 0.52, z * (W / 2 + 0.02)));

    g.add(at(box(0.05, 0.16, 0.14, M.dark, 0.02), 0.82, 1.62, z * (W / 2 + 0.1)));
  }
  g.add(at(box(0.07, 0.38, W - 0.1, M.body, 0.03), -2.12, 1.33, 0));
  g.add(at(box(0.06, 0.36, W - 0.2, M.body, 0.03), -0.66, 1.33, 0));

  for (const z of [0.7, -0.7]) g.add(tube(M, [-0.75, 1.5, z], [-0.75, 2.05, z], 0.035));
  g.add(tube(M, [-0.75, 2.05, -0.7], [-0.75, 2.05, 0.7], 0.035));

  g.add(at(box(0.08, 0.42, 1.0, M.dark, 0.02), 2.15, 1.0, 0));
  for (let i = -3; i <= 3; i++) g.add(at(box(0.03, 0.34, 0.04, M.body, 0.01), 2.2, 1.0, i * 0.13));
  for (const z of [0.68, -0.68]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 20), M.light);
    h.rotation.z = Math.PI / 2;
    g.add(at(h, 2.17, 1.07, z));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 20), M.chrome);
    ring.rotation.y = Math.PI / 2;
    g.add(at(ring, 2.2, 1.07, z));
    g.add(at(box(0.1, 0.16, 0.08, M.tail, 0.02), -2.17, 1.25, z + (z > 0 ? 0.12 : -0.12)));
  }
  g.add(at(box(0.22, 0.2, W + 0.05, M.dark, 0.04), 2.2, 0.62, 0));

  for (const z of [0.55, 0.2, -0.2, -0.55]) g.add(tube(M, [2.38, 0.6, z], [2.38, 1.3, z], 0.03));
  g.add(tube(M, [2.38, 1.3, -0.6], [2.38, 1.3, 0.6], 0.035));
  g.add(tube(M, [2.38, 0.95, -0.8], [2.38, 0.95, 0.8], 0.035));
  g.add(at(box(0.2, 0.18, W - 0.2, M.dark, 0.03), -2.2, 0.62, 0));

  for (const x of [1.42, -1.42]) for (const z of [1, -1]) {
    const w = wheel(M, 0.44, 0.34, true);
    g.add(at(w, x, 0.44, z * (W / 2 - 0.02)));
  }

  const spare = wheel(M, 0.36, 0.26, true);
  spare.rotation.z = Math.PI / 2;
  g.add(at(spare, -1.35, 1.3, 0));
  return g;
}

function buildMotorcycle(): THREE.Group {
  const M = materials();
  M.body.color.set(0x3a4fa8);
  const g = new THREE.Group();
  const R = 0.32;
  g.add(at(wheel(M, R, 0.11), 0.74, R, 0), at(wheel(M, R, 0.15), -0.72, R, 0));

  g.add(tube(M, [0.42, 0.98, 0], [-0.1, 0.42, 0], 0.035, M.rim));
  g.add(tube(M, [0.42, 0.98, 0], [-0.35, 0.82, 0], 0.035, M.rim));
  g.add(tube(M, [-0.1, 0.42, 0], [-0.35, 0.82, 0], 0.03, M.rim));
  g.add(tube(M, [-0.2, 0.5, 0.1], [-0.72, R, 0.1], 0.03, M.dark));
  g.add(tube(M, [-0.2, 0.5, -0.1], [-0.72, R, -0.1], 0.03, M.dark));

  for (const z of [0.07, -0.07]) g.add(tube(M, [0.44, 1.02, z], [0.74, R, z], 0.025, M.chrome));
  g.add(tube(M, [0.38, 1.1, -0.3], [0.38, 1.1, 0.3], 0.018, M.dark));
  g.add(tube(M, [0.44, 1.02, 0], [0.38, 1.1, 0], 0.025, M.dark));

  const tank = box(0.5, 0.24, 0.3, M.body, 0.11); tank.rotation.z = -0.12; g.add(at(tank, 0.14, 0.94, 0));
  g.add(at(box(0.5, 0.08, 0.24, M.dark, 0.04), -0.32, 0.86, 0));
  const tail = box(0.34, 0.1, 0.16, M.body, 0.04); tail.rotation.z = 0.15; g.add(at(tail, -0.66, 0.92, 0));
  g.add(at(box(0.4, 0.3, 0.24, M.rim, 0.06), 0.02, 0.52, 0));
  g.add(tube(M, [0.1, 0.4, 0.13], [-0.85, 0.5, 0.15], 0.045, M.chrome));
  const fender = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.03, 6, 16, Math.PI * 0.6), M.body);
  fender.rotation.z = Math.PI * 0.25;
  g.add(at(fender, 0.74, R, 0));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20), M.light);
  head.rotation.z = Math.PI / 2;
  g.add(at(head, 0.5, 0.98, 0));
  g.add(at(box(0.03, 0.05, 0.1, M.tail, 0.01), -0.84, 0.92, 0));
  return g;
}

function buildTruck(): THREE.Group {
  const M = materials();
  M.body.color.set(0x2f4a7a);
  const g = new THREE.Group();
  const W = 2.3;
  g.add(at(box(5.6, 0.25, 1.1, M.dark, 0.03), 0, 0.72, 0));
  g.add(at(box(1.6, 1.9, W, M.body, 0.12), 2.0, 1.85, 0));
  g.add(at(box(0.06, 0.8, W - 0.3, M.glass, 0.02), 2.8, 2.25, 0));
  for (const z of [1, -1]) g.add(at(box(0.7, 0.55, 0.04, M.glass, 0.02), 2.15, 2.25, z * (W / 2 - 0.01)));
  g.add(at(box(0.06, 0.5, W - 0.5, M.dark, 0.02), 2.82, 1.25, 0));
  for (const z of [0.85, -0.85]) g.add(at(box(0.05, 0.14, 0.3, M.light, 0.02), 2.82, 1.05, z));
  g.add(at(box(0.25, 0.25, W, M.dark, 0.04), 2.8, 0.72, 0));
  g.add(at(box(3.8, 2.3, W + 0.05, M.cargo, 0.05), -0.85, 2.05, 0));
  for (const z of [1, -1]) g.add(at(box(3.6, 0.08, 0.02, M.body, 0.01), -0.85, 1.4, z * (W / 2 + 0.03)));
  for (const z of [0.85, -0.85]) g.add(at(box(0.04, 0.12, 0.2, M.tail, 0.01), -2.77, 0.95, z));
  const R = 0.5;
  const axles: Array<[x: number, width: number]> = [[2.0, 0.32], [-1.5, 0.5], [-2.4, 0.5]];
  for (const [x, wdt] of axles) for (const z of [1, -1]) {
    g.add(at(wheel(M, R, wdt), x, R, z * (W / 2 - wdt / 2 + 0.05)));
  }
  return g;
}

function buildProcedural(type: VehicleType): THREE.Group {
  if (type === 'motorcycles') return buildMotorcycle();
  if (type === 'trucks') return buildTruck();
  return buildPickup();
}
