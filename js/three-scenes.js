import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/loaders/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Normalizes any loaded GLB so it sits centered at origin with a predictable target size.
 */
function normalizeModel(root, targetSize = 2.6) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;

  root.position.sub(center);
  const pivot = new THREE.Group();
  pivot.add(root);
  pivot.scale.setScalar(scale);
  return pivot;
}

function createStage({ canvasId, statusId, modelPath, targetSize, initialTilt, rimColor }) {
  const canvas = document.getElementById(canvasId);
  const statusEl = document.getElementById(statusId);
  if (!canvas) return null;

  const container = canvas.parentElement;
  const width = container.clientWidth || 640;
  const height = container.clientHeight || 480;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.65;

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 0.65, 4.6);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.9;

  // Stark editorial lighting: warm key light + cool fill + crimson rim
  const ambient = new THREE.AmbientLight(0xf9f4ec, 1.35);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(4, 6, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xeae6df, 0.9);
  fillLight.position.set(-4, 2, 3);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(rimColor, 1.6);
  rimLight.position.set(-3, 3, -4);
  scene.add(rimLight);

  // Subtle architectural floor grid plane
  const gridHelper = new THREE.GridHelper(6, 12, 0x121212, 0xbab4a8);
  gridHelper.position.y = -1.35;
  gridHelper.material.opacity = 0.3;
  gridHelper.material.transparent = true;
  scene.add(gridHelper);

  let modelPivot = null;
  const loader = new GLTFLoader();

  if (window.location.protocol === "file:") {
    if (statusEl) statusEl.textContent = "SERVE VIA HTTP FOR .GLB (RUN SERVE.PS1)";
    const fallbackGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
    const fallbackEdges = new THREE.EdgesGeometry(fallbackGeo);
    const fallbackWire = new THREE.LineSegments(
      fallbackEdges,
      new THREE.LineBasicMaterial({ color: 0x121212 })
    );
    modelPivot = new THREE.Group();
    modelPivot.add(fallbackWire);
    scene.add(modelPivot);
  } else {
    if (statusEl) statusEl.textContent = "LOADING_3D_SPECIMEN...";
    loader.load(
      modelPath,
      (gltf) => {
        modelPivot = normalizeModel(gltf.scene, targetSize);
        modelPivot.rotation.set(initialTilt.x, initialTilt.y, initialTilt.z);
        scene.add(modelPivot);
        if (statusEl) statusEl.textContent = "SPECIMEN_READY // DRAG_ORBIT";
      },
      (progress) => {
        if (progress.total && statusEl) {
          const pct = Math.round((progress.loaded / progress.total) * 100);
          statusEl.textContent = `LOADING_${pct}%`;
        }
      },
      (err) => {
        console.warn(`Failed loading ${modelPath}:`, err);
        if (statusEl) statusEl.textContent = "MODEL_LOAD_ERR // CHECK_CONSOLE";
      }
    );
  }

  // Resize handling
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  ro.observe(container);

  let scrollTilt = 0;

  function render() {
    controls.update();
    if (modelPivot) {
      modelPivot.rotation.x = THREE.MathUtils.lerp(
        modelPivot.rotation.x,
        initialTilt.x + scrollTilt,
        0.08
      );
    }
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  return {
    setScrollTilt(val) {
      scrollTilt = val;
    },
    pulseAccent() {
      rimLight.intensity = 4.2;
      setTimeout(() => {
        rimLight.intensity = 1.6;
      }, 280);
    },
  };
}

export function initThreeExhibits() {
  const newspapersStage = createStage({
    canvasId: "canvas-newspapers",
    statusId: "newspapers-status",
    modelPath: "assets/models/newspapers.glb",
    targetSize: 2.8,
    initialTilt: { x: 0.18, y: 0.35, z: 0 },
    rimColor: 0xd62828,
  });

  const iphoneStage = createStage({
    canvasId: "canvas-iphone",
    statusId: "iphone-status",
    modelPath: "assets/models/iphone.glb",
    targetSize: 2.65,
    initialTilt: { x: 0.06, y: -0.3, z: 0.04 },
    rimColor: 0xd62828,
  });

  return { newspapersStage, iphoneStage };
}
