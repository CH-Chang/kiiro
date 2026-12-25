import {
  CanvasTexture,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { prefersReducedMotion } from '../../shared/motion.js';

const width = 3.37;
const height = 2.125;
const depth = 0.05;
const marker = '#ffd21f';
const ink = '#1b1b1d';
const drawDuration = 1.8;

function createCardShape(radius: number) {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y).quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius).quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y).quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius).quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

function createPrint() {
  const canvas = document.createElement('canvas');
  canvas.width = 1348;
  canvas.height = 850;
  const context = canvas.getContext('2d')!;
  context.fillStyle = marker;
  context.beginPath();
  context.moveTo(92, 642);
  context.lineTo(812, 622);
  context.lineTo(800, 716);
  context.lineTo(80, 732);
  context.fill();
  context.fillStyle = '#fefefc';
  context.font = '700 124px "Noto Sans TC", sans-serif';
  context.fillText('KIIRO', 100, 200);
  context.fillStyle = '#000';
  context.font = '700 78px "Noto Sans TC", sans-serif';
  context.fillText('每一筆都省下來', 116, 702);
  context.fillStyle = '#c9b46a';
  context.beginPath();
  context.roundRect(104, 330, 168, 128, 24);
  context.fill();
  context.strokeStyle = ink;
  context.lineWidth = 5;
  context.strokeRect(160, 330, 56, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const createRibbon = () =>
  new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(-3.4, -1.5, -1.2),
      new Vector3(-1.4, -1.55, 0.9),
      new Vector3(1.9, -0.7, 0.8),
      new Vector3(2.2, 0.9, -0.7),
      new Vector3(-0.6, 1.5, -0.9),
      new Vector3(-2.5, 0.75, 0.2),
      new Vector3(-2.1, 1.75, 0.7),
      new Vector3(2.6, 1.75, -0.4),
    ]),
    220,
    0.075,
    10,
  );

export function mountHeroScene(container: HTMLElement) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 40);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  const body = new ExtrudeGeometry(createCardShape(0.16), {
    depth,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 16,
  });
  const print = new PlaneGeometry(width, height);
  const ribbon = createRibbon();
  const texture = createPrint();
  const plastic = new MeshPhysicalMaterial({
    color: ink,
    roughness: 0.32,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    iridescence: 0.7,
    iridescenceIOR: 1.5,
  });
  const inkPrint = new MeshPhysicalMaterial({ map: texture, transparent: true, roughness: 0.4, clearcoat: 1 });
  const stroke = new MeshBasicMaterial({ color: marker });

  const front = new Mesh(print, inkPrint);
  front.position.z = depth + 0.0135;
  const back = new Mesh(print, inkPrint);
  back.position.z = -0.0135;
  back.rotation.y = Math.PI;
  const card = new Group().add(new Mesh(body, plastic), front, back);
  card.scale.setScalar(1.18);
  const line = new Mesh(ribbon, stroke);
  const stage = new Group().add(card, line);
  scene.add(stage);

  const still = prefersReducedMotion() || document.documentElement.classList.contains('still');
  const target = { x: 0, y: 0 };
  const indexCount = ribbon.index!.count;
  let spin = 0;
  let spinTarget = 0;
  let elapsed = still ? drawDuration : 0;
  let last = 0;

  const render = (now: number) => {
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    elapsed += delta;
    const ease = 1 - Math.exp(-delta * 5);
    spin += (spinTarget - spin) * ease;
    stage.rotation.x += (target.y * 0.3 - stage.rotation.x) * ease;
    stage.rotation.y += (target.x * 0.45 - stage.rotation.y) * ease;
    card.rotation.set(-0.18 + Math.sin(elapsed * 0.7) * 0.05, -0.42 + spin + Math.sin(elapsed * 0.5) * 0.12, 0.1);
    card.position.y = Math.sin(elapsed * 0.9) * 0.07;
    const drawn = 1 - (1 - Math.min(1, elapsed / drawDuration)) ** 3;
    ribbon.setDrawRange(0, Math.floor((indexCount * drawn) / 6) * 6);
    renderer.render(scene, camera);
  };

  const resize = new ResizeObserver(([{ contentRect }]) => {
    if (!contentRect.width || !contentRect.height) return;
    renderer.setSize(contentRect.width, contentRect.height);
    camera.aspect = contentRect.width / contentRect.height;
    camera.position.z = Math.max(8.2, 9.8 / camera.aspect);
    camera.updateProjectionMatrix();
    if (still) render(0);
  });
  resize.observe(container);

  const visibility = new IntersectionObserver(([{ isIntersecting }]) => {
    last = 0;
    renderer.setAnimationLoop(isIntersecting && !still ? render : null);
  });
  visibility.observe(container);

  const listeners = new AbortController();
  addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      target.x = (clientX / innerWidth) * 2 - 1;
      target.y = (clientY / innerHeight) * 2 - 1;
    },
    { passive: true, signal: listeners.signal },
  );
  container.addEventListener(
    'click',
    () => {
      spinTarget += Math.PI * 2;
    },
    { signal: listeners.signal },
  );

  return () => {
    listeners.abort();
    resize.disconnect();
    visibility.disconnect();
    renderer.setAnimationLoop(null);
    for (const resource of [body, print, ribbon, texture, plastic, inkPrint, stroke, environment]) resource.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
