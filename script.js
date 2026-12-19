(() => {
  const LANG_DB = {
    en: ["I Love You"],
    indian: [
      "मैं तुमसे प्यार करता हूँ", "मैं तुमसे प्यार करती हूँ", "আমি তোমাকে ভালোবাসি",
      "నేను నిన్ను ప్రేమిస్తున్నాను", "நான் உன்னை காதலிக்கிறேன்", "मी तुझ्यावर प्रेम करतो",
      "હું તને પ્રેમ કરું છું", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ",
      "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു", "ମୁଁ ତୁମକୁ ଭଲ ପାଏ", "মই তোমাক ভাল পাওঁ",
      "میں تم سے محبت کرتا ہوں", "म तिमीलाई माया गर्छु"
    ],
    european: [
      "Je t'aime", "Te amo", "Ich liebe dich", "Ti amo", "Eu te amo",
      "Ik hou van jou", "Я тебя люблю", "Kocham cię", "Я тебе кохаю", "Σ'αγαπώ",
      "Jag älskar dig", "Jeg elsker deg", "Jeg elsker dig", "Rakastan sinua", "Ég elska þig",
      "Miluji tě", "Ľúbim ťa", "Szeretlek", "Te iubesc", "Обичам те",
      "Volim te", "Волим те", "Seni seviyorum", "Tá grá agam duit", "Rwy'n dy garu di", "Te amo"
    ],
    asian: [
      "愛してる", "사랑해", "我爱你", "我愛你", "أحبك", "دوستت دارم",
      "אני אוהב אותך", "ฉันรักคุณ", "Anh yêu em", "Aku cinta kamu",
      "Saya cinta padamu", "Mahal kita", "Nakupenda", "እወድሻለሁ"
    ]
  };

  const PALETTES = {
    lavenderGold: ["#ffffff", "#f472b6", "#c4b5fd", "#fcd34d", "#a855f7"],
    roseWhite: ["#ffffff", "#fbcfe8", "#f472b6", "#fdf4ff", "#fda4af"],
    violetGold: ["#ffffff", "#d8b4fe", "#a855f7", "#fde047", "#f59e0b"],
    mono: ["#ffffff", "#e2e8f0", "#cbd5e1", "#94a3b8", "#f8fafc"]
  };

  const canvas = document.getElementById("artCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const offImg = document.createElement("canvas");
  const offCtx = offImg.getContext("2d", { willReadFrequently: true });

  const isMobile = window.innerWidth < 768;
  let density = isMobile ? 3500 : 7000;
  let speedMul = 1.0, brightnessAdj = 0, contrastAdj = 1.3, featureBoost = true;
  let langMode = "all", paletteKey = "lavenderGold", revealStyle = "bwHighlights", bgColor = "#05030a";

  let activePhrases = [], atlas = [], glowDot = null;
  let particles = [], targetPoints = [], uploadedImg = null;
  let playing = true, elapsed = 0, manualZoom = 1.0, currentZoom = 1.0;
  let audioEl = null, isMuted = false, finalShown = false;

  const $ = id => document.getElementById(id);

  function buildGlowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    grd.addColorStop(0, "rgba(252, 211, 77, 0.9)");
    grd.addColorStop(0.4, "rgba(244, 114, 182, 0.35)");
    grd.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 32, 32);
    glowDot = c;
  }

  function getActivePhrases() {
    if (langMode === "all") return [...LANG_DB.en, ...LANG_DB.indian, ...LANG_DB.european, ...LANG_DB.asian];
    return LANG_DB[langMode] || LANG_DB.en;
  }

  function buildAtlas() {
    activePhrases = getActivePhrases();
    $("langCount").textContent = `Languages: ${activePhrases.length}`;
    const cols = PALETTES[paletteKey] || PALETTES.lavenderGold;
    atlas = activePhrases.map(phrase => {
      return cols.map(col => {
        const c = document.createElement("canvas");
        const g = c.getContext("2d");
        const font = `italic 600 18px "Cormorant Garamond", "Noto Sans", Georgia, serif`;
        g.font = font;
        const w = Math.max(24, Math.ceil(g.measureText(phrase).width) + 12);
        const h = 28;
        c.width = w; c.height = h;
        g.font = font;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = col;
        g.fillText(phrase, w / 2, h / 2);
        return c;
      });
    });
  }

  function generateDefaultSilhouette() {
    const w = 150, h = 190;
    offImg.width = w; offImg.height = h;
    offCtx.fillStyle = "#000";
    offCtx.fillRect(0, 0, w, h);

    const g = offCtx.createRadialGradient(w * 0.5, h * 0.38, 6, w * 0.5, h * 0.42, 60);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#b0b0b0");
    g.addColorStop(1, "#000000");
    offCtx.fillStyle = g;
    offCtx.beginPath();
    offCtx.ellipse(w * 0.5, h * 0.36, 32, 42, 0, 0, Math.PI * 2);
    offCtx.fill();

    // Subtle facial highlights + shoulders silhouette
    offCtx.fillStyle = "#dcdcdc";
    offCtx.beginPath();
    offCtx.ellipse(w * 0.5, h * 0.85, 55, 42, 0, Math.PI, Math.PI * 2);
    offCtx.fill();

    offCtx.strokeStyle = "#ffffff";
    offCtx.lineWidth = 2.2;
    offCtx.beginPath();
    offCtx.arc(w * 0.41, h * 0.34, 4, 0, Math.PI * 2);
    offCtx.arc(w * 0.59, h * 0.34, 4, 0, Math.PI * 2);
    offCtx.stroke();
    extractPointsFromOffscreen(w, h);
  }

  function sampleUploadedPhoto() {
    if (!uploadedImg) return generateDefaultSilhouette();
    const maxDim = 180;
    const scale = Math.min(maxDim / uploadedImg.width, maxDim / uploadedImg.height);
    const w = Math.max(40, Math.round(uploadedImg.width * scale));
    const h = Math.max(40, Math.round(uploadedImg.height * scale));
    offImg.width = w; offImg.height = h;

    offCtx.fillStyle = "#000";
    offCtx.fillRect(0, 0, w, h);
    offCtx.drawImage(uploadedImg, 0, 0, w, h);
    extractPointsFromOffscreen(w, h);
  }

  function extractPointsFromOffscreen(w, h) {
    const imgData = offCtx.getImageData(0, 0, w, h).data;
    const lums = new Float32Array(w * h);

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      let v = (0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2]) / 255;
      v = ((v - 0.5) * contrastAdj + 0.5) + (brightnessAdj / 100);
      lums[i] = Math.max(0, Math.min(1, v));
    }

    targetPoints = [];
    const viewW = window.innerWidth, viewH = window.innerHeight;
    const fitScale = Math.min((viewW * 0.78) / w, (viewH * 0.68) / h);
    const offsetX = (viewW - w * fitScale) / 2;
    const offsetY = (viewH - h * fitScale) / 2 - 12;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const lum = lums[i];
        const gx = Math.abs(lums[i + 1] - lums[i - 1]);
        const gy = Math.abs(lums[i + w] - lums[i - w]);
        const edge = Math.min(1, (gx + gy) * 2.2);
        const weight = featureBoost ? Math.max(lum, edge * 0.95) : lum;

        if (weight > 0.14) {
          targetPoints.push({
            tx: offsetX + x * fitScale + (Math.random() - 0.5) * fitScale,
            ty: offsetY + y * fitScale + (Math.random() - 0.5) * fitScale,
            lum, edge: edge > 0.25, weight
          });
        }
      }
    }
    if (targetPoints.length === 0) targetPoints.push({ tx: viewW / 2, ty: viewH / 2, lum: 1, edge: true, weight: 1 });
    assignParticles();
  }

  function assignParticles() {
    const viewW = window.innerWidth, viewH = window.innerHeight;
    particles = [];
    $("wordCount").textContent = `Words: ${density.toLocaleString()}`;

    for (let i = 0; i < density; i++) {
      const tp = targetPoints[Math.floor(Math.random() * targetPoints.length)];
      const angle = Math.random() * Math.PI * 2;
      const spread = (0.3 + Math.random() * 0.9) * Math.max(viewW, viewH) * 0.75;
      const isHighlight = (i % 13 === 0) || (tp.edge && i % 4 === 0);

      particles.push({
        x: viewW / 2 + Math.cos(angle) * spread,
        y: viewH / 2 + Math.sin(angle) * spread,
        sx: viewW / 2 + Math.cos(angle) * spread,
        sy: viewH / 2 + Math.sin(angle) * spread,
        tx: tp.tx, ty: tp.ty,
        lum: tp.lum, edge: tp.edge,
        phraseIdx: i % activePhrases.length,
        colorIdx: isHighlight ? (1 + (i % 3)) : 0,
        scale: 0.42 + Math.random() * 0.65,
        depth: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 14,
        glow: (i % 28 === 0)
      });
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sampleUploadedPhoto();
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  let lastTime = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (playing) elapsed += dt * speedMul;

    const vw = window.innerWidth, vh = window.innerHeight;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, vw, vh);

    // 7-Stage Cinematic Camera & Morph Progression
    let stageNum = 1, stageZoom = 2.5, morph = 0, bwBlend = 0, highlightGlow = 0;

    if (elapsed < 2.5) {
      stageNum = 1; stageZoom = 2.5 - (elapsed / 2.5) * 0.6;
    } else if (elapsed < 5.5) {
      stageNum = 2; stageZoom = 1.9 - ((elapsed - 2.5) / 3.0) * 0.5;
    } else if (elapsed < 8.5) {
      stageNum = 3; stageZoom = 1.4 - ((elapsed - 5.5) / 3.0) * 0.35;
    } else if (elapsed < 12.0) {
      stageNum = 4; stageZoom = 1.05;
      morph = easeInOutCubic((elapsed - 8.5) / 3.5) * 0.45;
    } else if (elapsed < 16.0) {
      stageNum = 5; stageZoom = 1.05 - ((elapsed - 12.0) / 4.0) * 0.05;
      morph = 0.45 + easeInOutCubic((elapsed - 12.0) / 4.0) * 0.55;
    } else if (elapsed < 18.5) {
      stageNum = 6; stageZoom = 1.0; morph = 1.0;
      bwBlend = (elapsed - 16.0) / 2.5;
    } else {
      stageNum = 7; stageZoom = 1.0; morph = 1.0; bwBlend = 1.0;
      highlightGlow = Math.min(1, (elapsed - 18.5) / 2.0);
      if (!finalShown && elapsed > 19.2) {
        finalShown = true;
        const ov = $("finalMessageOverlay");
        ov.classList.remove("hidden");
        requestAnimationFrame(() => ov.classList.add("visible"));
      }
    }

    currentZoom += (stageZoom * manualZoom - currentZoom) * 0.08;
    $("stageLabel").textContent = `Stage ${stageNum}/7`;
    $("zoomStatus").textContent = `Zoom: ${currentZoom.toFixed(2)}x`;

    ctx.save();
    ctx.translate(vw / 2, vh / 2);
    ctx.scale(currentZoom, currentZoom);
    ctx.translate(-vw / 2, -vh / 2);

    const floatAmp = 1 - morph * 0.92;
    const tSec = now * 0.001;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const fx = p.sx + Math.sin(tSec * 0.7 + p.phase) * 28 * p.depth + p.vx * Math.min(elapsed, 6) * 0.4;
      const fy = p.sy + Math.cos(tSec * 0.6 + p.phase) * 22 * p.depth + p.vy * Math.min(elapsed, 6) * 0.4;

      const x = fx + (p.tx - fx) * morph + Math.sin(tSec * 1.4 + p.phase) * (1.2 * floatAmp);
      const y = fy + (p.ty - fy) * morph + Math.cos(tSec * 1.2 + p.phase) * (1.2 * floatAmp);

      // Cull off-screen words for high mobile FPS
      const sx = (x - vw / 2) * currentZoom + vw / 2;
      const sy = (y - vh / 2) * currentZoom + vh / 2;
      if (sx < -80 || sx > vw + 80 || sy < -40 || sy > vh + 40) continue;

      let cIdx = p.colorIdx;
      if (revealStyle === "pureBw" && bwBlend > 0.3) cIdx = 0;
      else if (revealStyle === "bwHighlights" && bwBlend > 0.4) {
        cIdx = (highlightGlow > 0.2 && p.edge && p.colorIdx > 0) ? p.colorIdx : 0;
      }

      const sprite = atlas[p.phraseIdx % atlas.length][cIdx];
      const sz = p.scale * (1 - morph * 0.38) * (0.7 + p.depth * 0.3);
      const w = sprite.width * sz;
      const h = sprite.height * sz;

      const targetAlpha = Math.max(0.12, p.lum * 0.95);
      const baseAlpha = 0.35 + 0.55 * p.depth;
      ctx.globalAlpha = Math.min(1, baseAlpha + (targetAlpha - baseAlpha) * morph);
      ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h);

      if (p.glow && highlightGlow > 0.2 && glowDot) {
        ctx.globalAlpha = 0.35 * highlightGlow;
        ctx.drawImage(glowDot, x - 10, y - 10, 20, 20);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  }

  function resetReplay() {
    elapsed = 0; finalShown = false; playing = true;
    $("btnPause").innerHTML = "&#10074;&#10074; Pause";
    const ov = $("finalMessageOverlay");
    ov.classList.remove("visible");
    ov.classList.add("hidden");
  }

  function bindUI() {
    $("densityRange").value = density;
    $("densityVal").textContent = density;

    $("btnPlay").onclick = () => { playing = true; };
    $("btnPause").onclick = () => {
      playing = !playing;
      $("btnPause").innerHTML = playing ? "&#10074;&#10074; Pause" : "&#9654; Resume";
    };
    $("btnReplay").onclick = resetReplay;
    $("btnZoomIn").onclick = () => { manualZoom = Math.min(3.0, manualZoom + 0.25); };
    $("btnZoomOut").onclick = () => { manualZoom = Math.max(0.55, manualZoom - 0.25); };

    $("btnFullscreen").onclick = () => {
      const el = document.documentElement;
      if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
      else (document.exitFullscreen || (() => {})).call(document);
    };

    $("btnCustomize").onclick = () => $("customDrawer").classList.toggle("hidden");
    $("btnCloseDrawer").onclick = () => $("customDrawer").classList.add("hidden");

    $("photoInput").onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        uploadedImg = img;
        URL.revokeObjectURL(url);
        $("btnRemovePhoto").classList.remove("hidden");
        sampleUploadedPhoto();
        resetReplay();
      };
      img.src = url;
    };

    $("btnRemovePhoto").onclick = () => {
      uploadedImg = null; $("photoInput").value = "";
      $("btnRemovePhoto").classList.add("hidden");
      sampleUploadedPhoto(); resetReplay();
    };

    $("audioInput").onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      if (audioEl) audioEl.pause();
      audioEl = new Audio(URL.createObjectURL(file));
      audioEl.loop = true;
      audioEl.volume = parseFloat($("volRange").value);
      audioEl.muted = isMuted;
      audioEl.play().catch(() => {});
      $("btnMute").classList.remove("hidden");
      $("audioExtra").classList.remove("hidden");
    };

    $("btnMute").onclick = () => {
      isMuted = !isMuted;
      if (audioEl) audioEl.muted = isMuted;
      $("btnMute").innerHTML = isMuted ? "&#128263;" : "&#128266;";
    };
    $("btnAudioPlay").onclick = () => { if (audioEl) audioEl.paused ? audioEl.play() : audioEl.pause(); };
    $("volRange").oninput = e => { if (audioEl) audioEl.volume = parseFloat(e.target.value); };

    $("msgInput").oninput = e => {
      $("finalMessageText").innerHTML = e.target.value.replace(/</g, "&lt;").replace(/\n/g, "<br/>");
    };
    $("langSelect").onchange = e => { langMode = e.target.value; buildAtlas(); assignParticles(); };
    $("paletteSelect").onchange = e => { paletteKey = e.target.value; buildAtlas(); };
    $("revealStyle").onchange = e => { revealStyle = e.target.value; };
    $("bgColorInput").oninput = e => { bgColor = e.target.value; document.body.style.background = bgColor; };

    $("densityRange").oninput = e => {
      density = parseInt(e.target.value, 10);
      $("densityVal").textContent = density;
      assignParticles();
    };
    $("speedRange").oninput = e => {
      speedMul = parseFloat(e.target.value);
      $("speedVal").textContent = speedMul.toFixed(1) + "x";
    };
    $("brightnessRange").oninput = e => {
      brightnessAdj = parseInt(e.target.value, 10);
      $("brightVal").textContent = brightnessAdj;
      sampleUploadedPhoto();
    };
    $("contrastRange").oninput = e => {
      contrastAdj = parseFloat(e.target.value);
      $("contrastVal").textContent = contrastAdj.toFixed(1);
      sampleUploadedPhoto();
    };
    $("featureBoost").onchange = e => { featureBoost = e.target.checked; sampleUploadedPhoto(); };

    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      manualZoom = Math.max(0.55, Math.min(3.0, manualZoom + (e.deltaY < 0 ? 0.12 : -0.12)));
    }, { passive: false });
  }

  buildGlowSprite();
  buildAtlas();
  bindUI();
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(animate);
})();
