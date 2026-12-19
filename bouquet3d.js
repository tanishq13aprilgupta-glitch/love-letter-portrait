(() => {
  const bCanvas = document.getElementById("bouquetCanvas");
  const btnBouquet = document.getElementById("btnBouquet");
  if (!bCanvas || !btnBouquet) return;

  bCanvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:none;z-index:2;touch-action:none;";

  let active = false, inited = false, rafId = null;
  let renderer, scene, camera, bouquet, bGeo;
  let rotY = 0.2, rotX = 0.14, camDist = 7.4, autoRot = true;
  let dragging = false, lx = 0, ly = 0, themeIdx = 0;

  const PHRASES = [
    "I love you", "Je t'aime", "मैं तुमसे प्यार करता हूँ", "Te amo", "Ich liebe dich",
    "Ti amo", "사랑해", "愛してる", "我爱你", "أحبك", "আমি তোমাকে ভালোবাসি",
    "Aku cinta kamu", "Jag älskar dig", "Nakupenda", "Seni seviyorum", "Szeretlek",
    "Я тебя люблю", "Mahal kita", "Eu te amo", "நான் உன்னை காதலிக்கிறேன்", "Rakastan sinua"
  ];

  function makeTextTex(bg, fg, rows) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const g = c.getContext("2d");
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); }
    g.font = "italic 600 17px Georgia, serif";
    g.textBaseline = "middle";
    let idx = 0;
    const step = 512 / rows;
    for (let y = step * 0.5; y < 512; y += step) {
      let x = -(idx % 3) * 28;
      while (x < 530) {
        const p = PHRASES[idx % PHRASES.length];
        g.fillStyle = fg || (idx % 4 === 0 ? "#fde68a" : "#ffffff");
        g.globalAlpha = 0.74 + (idx % 3) * 0.09;
        g.fillText(p, x, y);
        x += g.measureText(p).width + 10;
        idx++;
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeBokehTex() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,0.95)");
    r.addColorStop(0.4, "rgba(255,190,210,0.45)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makePetalGeo(w, h, cup, ruffle, pointed) {
    const geo = new THREE.PlaneGeometry(w, h, 8, 10);
    geo.translate(0, h / 2, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i);
      const yn = y / h, xn = x / (w / 2);
      const taper = pointed
        ? Math.sin(yn * Math.PI) * (1 - yn * 0.4)
        : Math.sin(Math.pow(yn, 0.55) * Math.PI * 0.93);
      x *= Math.max(0.16, taper);
      const z = Math.sin(yn * Math.PI) * cup - (xn * xn) * (cup * 0.7) + Math.sin(xn * 10) * yn * ruffle;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function init3D() {
    if (inited || typeof THREE === "undefined") return;
    inited = true;

    renderer = new THREE.WebGLRenderer({ canvas: bCanvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 100);

    scene.add(new THREE.AmbientLight(0xffd6e0, 0.95));
    const l1 = new THREE.PointLight(0xff8fab, 2.4, 25); l1.position.set(2.5, 4.5, 4);
    const l2 = new THREE.PointLight(0xc084fc, 2.0, 25); l2.position.set(-4, 2, -3);
    const l3 = new THREE.PointLight(0xfde68a, 1.6, 18); l3.position.set(0, -1, 3.5);
    scene.add(l1, l2, l3);

    const petalTex = makeTextTex(null, null, 24);
    const collarTex = makeTextTex("#1b130a", "#fef08a", 9);
    const bokehTex = makeBokehTex();

    bouquet = new THREE.Group();
    scene.add(bouquet);

    function addPeony(x, y, z, scale, col, glow, add) {
      const f = new THREE.Group();
      f.position.set(x, y, z);
      f.scale.setScalar(scale);
      const geo = makePetalGeo(0.85, 1.05, 0.24, 0.06, false);
      const mat = new THREE.MeshStandardMaterial({
        map: petalTex, color: col, emissive: glow, emissiveIntensity: add ? 1.15 : 0.65,
        transparent: true, alphaTest: 0.08, side: THREE.DoubleSide,
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !add
      });
      [[6, 0.35, 0.06, 0.62], [10, 0.68, 0.14, 0.85], [14, 1.05, 0.22, 1.02]].forEach((L, li) => {
        for (let i = 0; i < L[0]; i++) {
          const a = (i / L[0]) * Math.PI * 2 + li * 0.4;
          const p = new THREE.Mesh(geo, mat);
          p.rotation.y = a; p.rotation.x = L[1];
          p.position.set(Math.sin(a) * L[2], 0, Math.cos(a) * L[2]);
          p.scale.setScalar(L[3]);
          f.add(p);
        }
      });
      f.lookAt(x * 1.4, y + 3.2, z * 1.4 + 0.6);
      bouquet.add(f);
    }

    function addLily(x, y, z, scale, col, glow) {
      const l = new THREE.Group();
      l.position.set(x, y, z);
      l.scale.setScalar(scale);
      const geo = makePetalGeo(0.62, 1.25, 0.26, 0.02, true);
      const mat = new THREE.MeshStandardMaterial({
        map: petalTex, color: col, emissive: glow, emissiveIntensity: 0.85,
        transparent: true, alphaTest: 0.06, side: THREE.DoubleSide
      });
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(geo, mat);
        p.rotation.y = (i / 6) * Math.PI * 2; p.rotation.x = 0.95;
        l.add(p);
      }
      l.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a })));
      l.lookAt(x * 1.8, y + 2.2, z * 1.8 + 0.8);
      bouquet.add(l);
    }

    window.rebuildBouquetTheme = (idx) => {
      while (bouquet.children.length) bouquet.remove(bouquet.children[0]);
      const themes = [
        { main: 0xf43f5e, g1: 0x9f1239, pink: 0xfb7185, g2: 0xbe185d, l1: 0xc4b5fd, gl1: 0x7c3aed, l2: 0xf472b6, gl2: 0xdb2777 },
        { main: 0xa855f7, g1: 0x6b21a8, pink: 0xf472b6, g2: 0xbe185d, l1: 0xfde047, gl1: 0xd97706, l2: 0xd8b4fe, gl2: 0x9333ea },
        { main: 0x3b82f6, g1: 0x1d4ed8, pink: 0x38bdf8, g2: 0x0284c7, l1: 0xa5f3fc, gl1: 0x06b6d4, l2: 0x818cf8, gl2: 0x4f46e5 }
      ];
      const T = themes[idx % themes.length];
      addPeony(0.0, 1.55, 0.05, 1.12, T.main, T.g1, false);
      addPeony(-0.55, 0.65, 0.45, 1.05, T.pink, T.g2, false);
      addPeony(-1.15, 0.15, 0.05, 0.82, 0x9f1239, 0x4c0519, false);
      addPeony(-0.92, 1.12, -0.25, 0.72, 0xffffff, 0xffe4e6, true);
      addPeony(0.98, 0.48, 0.25, 0.85, 0xffffff, 0xfef3c7, true);
      addLily(1.15, 1.15, -0.15, 0.78, T.l2, T.gl2);
      addLily(0.18, -0.08, 0.72, 0.76, T.l1, T.gl1);
      addLily(1.42, 0.08, -0.2, 0.62, 0x8b5cf6, 0x5b21b6);

      const stemMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 });
      const leafGeo = makePetalGeo(0.55, 1.15, 0.15, 0.03, true);
      const leafMat = new THREE.MeshStandardMaterial({
        map: petalTex, color: 0x4ade80, emissive: 0x14532d, emissiveIntensity: 0.7,
        transparent: true, alphaTest: 0.08, side: THREE.DoubleSide
      });
      [[0,1.4,0], [-0.5,0.6,0.4], [-1.1,0.1,0], [0.9,0.4,0.2], [1.1,1.0,-0.1], [0.2,-0.1,0.6]].forEach(([tx, ty, tz], i) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx * 0.15, -1.65, tz * 0.15),
          new THREE.Vector3(tx * 0.45, -0.5, tz * 0.45),
          new THREE.Vector3(tx, ty, tz)
        ]);
        bouquet.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.042, 6, false), stemMat));
        const lf = new THREE.Mesh(leafGeo, leafMat);
        const a = (i / 6) * Math.PI * 2;
        lf.position.set(Math.cos(a) * 0.45, -0.6, Math.sin(a) * 0.45);
        lf.rotation.set(1.15, a, 0);
        bouquet.add(lf);
      });

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.43, 0.42, 32, 1, true),
        new THREE.MeshStandardMaterial({ map: collarTex, emissive: 0xfde68a, emissiveMap: collarTex, emissiveIntensity: 0.55, side: THREE.DoubleSide })
      );
      collar.position.y = -0.92;
      bouquet.add(collar);
    };

    window.rebuildBouquetTheme(0);

    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 32),
      new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xf43f5e, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = -1.72;
    scene.add(floorGlow);

    bGeo = new THREE.BufferGeometry();
    const bPos = new Float32Array(270);
    for (let i = 0; i < 270; i += 3) {
      bPos[i] = (Math.random() - 0.5) * 9;
      bPos[i + 1] = (Math.random() - 0.5) * 7;
      bPos[i + 2] = (Math.random() - 0.5) * 7 - 1;
    }
    bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    scene.add(new THREE.Points(bGeo, new THREE.PointsMaterial({
      map: bokehTex, size: 0.35, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false
    })));

    const startD = (x, y) => { dragging = true; lx = x; ly = y; };
    const moveD = (x, y) => {
      if (!dragging) return;
      rotY += (x - lx) * 0.009;
      rotX = Math.max(-0.4, Math.min(0.65, rotX + (y - ly) * 0.006));
      lx = x; ly = y;
    };
    bCanvas.addEventListener("mousedown", e => startD(e.clientX, e.clientY));
    window.addEventListener("mousemove", e => moveD(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => dragging = false);
    bCanvas.addEventListener("touchstart", e => startD(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    bCanvas.addEventListener("touchmove", e => moveD(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    bCanvas.addEventListener("touchend", () => dragging = false);

    window.addEventListener("resize", () => {
      if (!inited) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  let last = performance.now();
  function renderLoop(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (autoRot && !dragging) rotY += dt * 0.38;
    bouquet.rotation.y = rotY;
    bouquet.rotation.x = rotX;
    bouquet.position.y = Math.sin(now * 0.0014) * 0.08;

    const arr = bGeo.attributes.position.array;
    for (let i = 1; i < arr.length; i += 3) {
      arr[i] += dt * 0.28;
      if (arr[i] > 3.8) arr[i] = -3.5;
    }
    bGeo.attributes.position.needsUpdate = true;

    camera.position.set(0, 0.35, camDist);
    camera.lookAt(0, 0.1, 0);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderLoop);
  }

  btnBouquet.addEventListener("click", () => {
    active = !active;
    const art = document.getElementById("artCanvas");
    if (active) {
      init3D();
      bCanvas.style.display = "block";
      if (art) art.style.display = "none";
      document.body.style.background = "radial-gradient(circle at 50% 38%, #3b0a12 0%, #150307 52%, #040102 100%)";
      btnBouquet.innerHTML = "&#128444; Portrait";
      last = performance.now();
      rafId = requestAnimationFrame(renderLoop);
    } else {
      if (rafId) cancelAnimationFrame(rafId);
      bCanvas.style.display = "none";
      if (art) art.style.display = "block";
      const bgIn = document.getElementById("bgColorInput");
      document.body.style.background = bgIn ? bgIn.value : "#05030a";
      btnBouquet.innerHTML = "&#127801; 3D Bouquet";
    }
  });

  document.getElementById("btnZoomIn")?.addEventListener("click", () => { if (active) camDist = Math.max(4.2, camDist - 0.7); });
  document.getElementById("btnZoomOut")?.addEventListener("click", () => { if (active) camDist = Math.min(11, camDist + 0.7); });
  document.getElementById("btnPause")?.addEventListener("click", () => { if (active) autoRot = !autoRot; });
  document.getElementById("paletteSelect")?.addEventListener("change", () => {
    if (inited && window.rebuildBouquetTheme) { themeIdx++; window.rebuildBouquetTheme(themeIdx); }
  });
})();
