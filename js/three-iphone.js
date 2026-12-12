/**
 * Creative, frameless 3D iPhone integration (no OrbitControls, no camera framing box).
 * Floats directly on the #f9f4ec editorial surface and responds to scroll + pointer parallax.
 */
(function () {
  async function initCreativeIphone() {
    const canvas = document.getElementById("canvas-iphone");
    if (!canvas) return null;

    const container = canvas.parentElement;
    let scrollRotation = 0;
    let pointerXNorm = 0;
    let pointerYNorm = 0;
    let glitchSpin = 0;

    const controller = {
      setScrollProgress(p) {
        // Smooth choreographed turn as visitor scrolls past Exhibit 02
        scrollRotation = (p - 0.5) * 1.45;
      },
      setPointerParallax(nx, ny) {
        pointerXNorm = nx;
        pointerYNorm = ny;
      },
      pulseSuppression() {
        glitchSpin = 0.65;
      },
    };

    // Fallback wireframe renderer if opened directly via file:// without HTTP
    if (window.location.protocol === "file:") {
      const ctx = canvas.getContext("2d");
      let t = 0;
      const drawFallback = () => {
        const w = (canvas.width = container.clientWidth || 420);
        const h = (canvas.height = container.clientHeight || 480);
        ctx.clearRect(0, 0, w, h);
        t += 0.025;
        const cx = w / 2 + pointerXNorm * 14;
        const cy = h / 2 + Math.sin(t) * 6 + pointerYNorm * 10;
        const pw = 165 * (0.85 + Math.abs(Math.cos(scrollRotation + t * 0.4)) * 0.2);
        const ph = 330;
        ctx.strokeStyle = "#121212";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);
        ctx.strokeStyle = "#d62828";
        ctx.strokeRect(cx - pw / 2 + 8, cy - ph / 2 + 12, pw - 16, ph - 24);
        ctx.fillStyle = "#121212";
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("IPHONE_14_PRO.GLB", cx, cy - 6);
        ctx.fillStyle = "#d62828";
        ctx.fillText("SIGNAL_SUPPRESSED", cx, cy + 14);
        requestAnimationFrame(drawFallback);
      };
      drawFallback();
      return controller;
    }

    try {
      const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
        import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/GLTFLoader.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js"),
      ]);

      const width = container.clientWidth || 480;
      const height = container.clientHeight || 520;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.72;

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 0.15, 4.9);

      // Editorial high-contrast lighting with crimson edge accent
      scene.add(new THREE.AmbientLight(0xf9f4ec, 1.3));
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(3.5, 5, 4.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd62828, 1.9);
      rimLight.position.set(-4, 2, -3.5);
      scene.add(rimLight);

      let pivot = null;
      const loader = new GLTFLoader();

      loader.load(
        "./assets/models/iphone.glb",
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.85 / maxDim;
          root.position.sub(center);

          pivot = new THREE.Group();
          pivot.add(root);
          pivot.scale.setScalar(scale);
          scene.add(pivot);
        },
        undefined,
        (err) => {
          console.warn("iPhone GLB load failed:", err);
        }
      );

      const ro = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
      ro.observe(container);

      let floatClock = 0;
      const renderLoop = () => {
        floatClock += 0.018;
        glitchSpin *= 0.92;

        if (pivot) {
          const targetY = -0.28 + scrollRotation + pointerXNorm * 0.35 + glitchSpin;
          const targetX = 0.08 + pointerYNorm * 0.22;
          const targetZ = Math.sin(floatClock * 0.7) * 0.045;

          pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, targetY, 0.075);
          pivot.rotation.x = THREE.MathUtils.lerp(pivot.rotation.x, targetX, 0.075);
          pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, targetZ, 0.075);
          pivot.position.y = Math.sin(floatClock) * 0.08;
        }

        rimLight.intensity = 1.9 + glitchSpin * 4.5;
        renderer.render(scene, camera);
        requestAnimationFrame(renderLoop);
      };
      renderLoop();
    } catch (err) {
      console.warn("Three.js initialization error:", err);
    }

    return controller;
  }

  window.initCreativeIphone = initCreativeIphone;
})();
