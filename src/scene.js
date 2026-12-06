import {
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  ACESFilmicToneMapping,
  SRGBColorSpace,
  DirectionalLight,
  Vector3,
  Mesh,
  PMREMGenerator,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { applyTexture, createPaintMaterial } from './materials.js';

// 1 unit = 1 cm. Outer size 10 cm, edge radius 5.5 mm.
const SIZE_CM = 10;
const RADIUS_CM = 0.55;
const HOME = new Vector3(13.6, 9.4, 15.4);

export function mountCube(canvas) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0xb7bcc2, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(33, 1, 0.1, 120);
  camera.position.copy(HOME);

  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  pmrem.dispose();

  const material = createPaintMaterial();
  const mesh = new Mesh(
    new RoundedBoxGeometry(SIZE_CM, SIZE_CM, SIZE_CM, 5, RADIUS_CM),
    material,
  );
  scene.add(mesh);

  const key = new DirectionalLight(0xfff7ee, 2.15);
  key.position.set(6, 11, 8);
  scene.add(key);

  const fill = new DirectionalLight(0xd7e4f4, 0.55);
  fill.position.set(-9, 4, -4);
  scene.add(fill);

  const rim = new DirectionalLight(0xffffff, 0.85);
  rim.position.set(-3, 10, -10);
  scene.add(rim);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.rotateSpeed = 0.75;
  controls.cursorStyle = 'grab';
  controls.target.set(0, 0, 0);
  controls.update();

  const homePosition = camera.position.clone();
  const homeTarget = controls.target.clone();
  const appearance = { hex: '#f1f1ea', textureId: 'glossy', metallic: false };

  function applyAppearance() {
    applyTexture(material, appearance.textureId);
    material.color.set(appearance.hex);
    if (appearance.metallic) {
      material.metalness = Math.max(material.metalness, 0.72);
      material.envMapIntensity = Math.max(material.envMapIntensity, 0.9);
    }
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let frame = 0;
  let running = true;
  let ready = false;

  function tick() {
    if (!running) return;
    controls.update();
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      canvas.dataset.ready = '1';
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  return {
    setAppearance({ hex, textureId, metallic }) {
      if (hex) appearance.hex = hex;
      if (textureId) appearance.textureId = textureId;
      appearance.metallic = Boolean(metallic);
      applyAppearance();
    },
    resetView() {
      controls.enableDamping = false;
      controls.update();
      camera.position.copy(homePosition);
      controls.target.copy(homeTarget);
      controls.update();
      controls.enableDamping = true;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      mesh.geometry.dispose();
      material.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
