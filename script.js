(() => {
  const LANG_DB = {
    en: [["ENGLISH", "I Love You"]],
    indian: [
      ["HINDI", "मैं तुमसे प्यार करता हूँ"], ["HINDI", "मैं तुमसे प्यार करती हूँ"],
      ["BENGALI", "আমি তোমাকে ভালোবাসি"], ["TELUGU", "నేను నిన్ను ప్రేమిస్తున్నాను"],
      ["TAMIL", "நான் உன்னை காதலிக்கிறேன்"], ["MARATHI", "मी तुझ्यावर प्रेम करतो"],
      ["GUJARATI", "હું તને પ્રેમ કરું છું"], ["PUNJABI", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ"],
      ["KANNADA", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ"], ["MALAYALAM", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു"],
      ["ODIA", "ମୁଁ ତୁମକୁ ଭଲ ପାଏ"], ["ASSAMESE", "মই তোমাক ভাল পাওঁ"],
      ["URDU", "میں تم سے محبت کرتا ہوں"], ["NEPALI", "म तिमीलाई माया गर्छु"]
    ],
    european: [
      ["FRENCH", "Je t'aime"], ["SPANISH", "Te amo"], ["GERMAN", "Ich liebe dich"],
      ["ITALIAN", "Ti amo"], ["PORTUGUESE", "Eu te amo"], ["DUTCH", "Ik hou van jou"],
      ["RUSSIAN", "Я тебя люблю"], ["POLISH", "Kocham cię"], ["UKRAINIAN", "Я тебе кохаю"],
      ["GREEK", "Σ'αγαπώ"], ["SWEDISH", "Jag älskar dig"], ["NORWEGIAN", "Jeg elsker deg"],
      ["DANISH", "Jeg elsker dig"], ["FINNISH", "Rakastan sinua"], ["ICELANDIC", "Ég elska þig"],
      ["CZECH", "Miluji tě"], ["SLOVAK", "Ľúbim ťa"], ["HUNGARIAN", "Szeretlek"],
      ["ROMANIAN", "Te iubesc"], ["BULGARIAN", "Обичам те"], ["CROATIAN", "Volim te"],
      ["SERBIAN", "Волим те"], ["TURKISH", "Seni seviyorum"], ["IRISH", "Tá grá agam duit"],
      ["WELSH", "Rwy'n dy garu di"], ["HAWAIIAN", "Aloha au ia 'oe"]
    ],
    asian: [
      ["JAPANESE", "愛してる"], ["KOREAN", "사랑해"], ["CHINESE", "我爱你"],
      ["CHINESE", "我愛你"], ["ARABIC", "أحبك"], ["PERSIAN", "دوستت دارم"],
      ["HEBREW", "אני אוהב אותך"], ["THAI", "ฉันรักคุณ"], ["VIETNAMESE", "Anh yêu em"],
      ["INDONESIAN", "Aku cinta kamu"], ["MALAY", "Saya cintakan awak"], ["FILIPINO", "Mahal kita"],
      ["SWAHILI", "Nakupenda"], ["AMHARIC", "እወድሻለሁ"]
    ]
  };
const PALETTES = {
    lavenderGold: ["#e9d5ff", "#f472b6", "#fcd34d"],
    roseWhite: ["#fdf2f8", "#f472b6", "#fda4af"],
    violetGold: ["#c4b5fd", "#a855f7", "#fde047"],
    mono: ["#ffffff", "#cbd5e1", "#e2e8f0"]
  };

  const canvas = document.getElementById("artCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const colorWallCvs = document.createElement("canvas");
  const bwPortCvs = document.createElement("canvas");
  const colPortCvs = document.createElement("canvas");
  const photoMaskCvs = document.createElement("canvas");

  let density = window.innerWidth < 768 ? 4000 : 7000;
  let speedMul = 1.0, brightnessAdj = 0, contrastAdj = 1.35, featureBoost = true;
  let langMode = "all", paletteKey = "lavenderGold", revealStyle = "bwHighlights", bgColor = "#05030a";

  let activePhrases = [], wordGrid = [], uploadedImg = null;
  let playing = true, elapsed = 0, manualZoom = 1.0, currentZoom = 5.5;
  let audioEl = null, isMuted = false, finalShown = false, renderedWordCount = 0;
  let userCursor = null, cursorFade = 0, vw = 1, vh = 1;
  let anchors = { eye: [0.46, 0.42], lips: [0.5, 0.6], ring: [0.64, 0.55], hair: [0.36, 0.28] };

  const $ = id => document.getElementById(id);

  function getActivePhrases() {
    if (langMode === "all") return [...LANG_DB.en, ...LANG_DB.indian, ...LANG_DB.european, ...LANG_DB.asian];
    return LANG_DB[langMode] || LANG_DB.en;
  }

  function buildDefaultPortraitData(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.44, r = Math.min(w, h) * 0.26;
    const rad = g.createRadialGradient(cx, cy - r * 0.1, r * 0.15, cx, cy, r * 1.45);
    rad.addColorStop(0, "#ffffff");
    rad.addColorStop(0.55, "#888888");
    rad.addColorStop(1, "#000000");
    g.fillStyle = rad;
    g.beginPath(); g.ellipse(cx, cy, r * 0.88, r * 1.15, 0, 0, Math.PI * 2); g.fill();

    // Eyes, nose, lips shading for classic demo portrait
    g.fillStyle = "#111";
    g.beginPath(); g.ellipse(cx - r * 0.34, cy - r * 0.14, r * 0.16, r * 0.08, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx + r * 0.34, cy - r * 0.14, r * 0.16, r * 0.08, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(cx - r * 0.34, cy - r * 0.14, r * 0.05, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + r * 0.34, cy - r * 0.14, r * 0.05, 0, Math.PI * 2); g.fill();

    g.strokeStyle = "#fff"; g.lineWidth = r * 0.06;
    g.beginPath(); g.moveTo(cx, cy - r * 0.08); g.lineTo(cx, cy + r * 0.22); g.stroke();
    g.fillStyle = "#ddd";
    g.beginPath(); g.ellipse(cx, cy + r * 0.45, r * 0.26, r * 0.09, 0, 0, Math.PI * 2); g.fill();

    // Shoulders
    const sh = g.createLinearGradient(0, cy + r, 0, h);
    sh.addColorStop(0, "#bbb"); sh.addColorStop(1, "#000");
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(cx, cy + r * 1.65, r * 1.5, r * 0.85, 0, Math.PI, Math.PI * 2); g.fill();
    return g.getImageData(0, 0, w, h).data;
  }
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x0, y0 + 10, barW, 2);
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(x0, y0 + 10, barW * Math.min(1, progress), 2.5);

    ctx.font = `600 9.5px Inter, sans-serif`;
    ctx.textAlign = "center";
    steps.forEach((st, i) => {
      const sx = x0 + (i / (steps.length - 1)) * barW;
      ctx.fillStyle = st === activeLabel ? "#fcd34d" : "rgba(226,232,240,0.55)";
      ctx.fillText(st, sx, y0 + 3);
    });
    ctx.restore();
  }

  let lastTime = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (playing) elapsed += dt * speedMul;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, vw, vh);

    let stageNum = 1, stageZoom = 5.6, wallAlpha = 0, bwAlpha = 0, spotAlpha = 0, tlProg = 0, tlLbl = "WORD";
    let shownWords = 30;

    if (elapsed < 3.0) {
      stageNum = 1; tlLbl = "WORD"; tlProg = (elapsed / 3.0) * 0.16;
      stageZoom = 5.6 - (elapsed / 3.0) * 2.4;
      wallAlpha = Math.max(0, (elapsed - 1.5) / 1.5);
      shownWords = Math.round(30 + (elapsed / 3.0) * 400);
    } else if (elapsed < 7.0) {
      stageNum = 2; tlLbl = "WORD"; tlProg = 0.16 + ((elapsed - 3.0) / 4.0) * 0.14;
      stageZoom = 3.2 - ((elapsed - 3.0) / 4.0) * 2.15;
      wallAlpha = 1;
      shownWords = Math.round(430 + ((elapsed - 3.0) / 4.0) * (renderedWordCount - 430));
    } else if (elapsed < 10.5) {
      stageNum = 3; tlLbl = "PORTRAIT"; tlProg = 0.30 + ((elapsed - 7.0) / 3.5) * 0.2;
      stageZoom = 1.05 - ((elapsed - 7.0) / 3.5) * 0.05;
      wallAlpha = 1 - ((elapsed - 7.0) / 3.5);
      bwAlpha = (elapsed - 7.0) / 3.5;
      shownWords = renderedWordCount;
    } else {
      stageNum = elapsed < 14.0 ? 4 : (elapsed < 17.5 ? 5 : (elapsed < 21.0 ? 6 : 7));
      stageZoom = 1.0; bwAlpha = 1; spotAlpha = Math.min(1, (elapsed - 10.5) / 1.2);
      shownWords = renderedWordCount;
      const cycle = ((elapsed - 10.5) % 12) / 12;
      tlProg = 0.36 + cycle * 0.64;
      tlLbl = cycle < 0.25 ? "EYE" : (cycle < 0.5 ? "LIPS" : (cycle < 0.75 ? "RING" : "HAIR"));
      if (!finalShown && elapsed > 18.0) {
        finalShown = true;
        const ov = $("finalMessageOverlay");
        ov.classList.remove("hidden");
        requestAnimationFrame(() => ov.classList.add("visible"));
      }
    }
    currentZoom += (stageZoom * manualZoom - currentZoom) * 0.1;
    $("stageLabel").textContent = stageNum >= 4 ? "CURSOR • colour" : `Stage ${stageNum}/7`;
    $("zoomStatus").textContent = `Zoom: ${currentZoom.toFixed(2)}x`;
    $("wordCount").textContent = `Words: ${shownWords.toLocaleString()}`;

    ctx.save();
    ctx.translate(vw / 2, vh / 2);
    ctx.scale(currentZoom, currentZoom);
    ctx.translate(-vw / 2, -vh / 2);

    if (wallAlpha > 0.01) {
      ctx.globalAlpha = wallAlpha;
      ctx.drawImage(revealStyle === "pureBw" ? bwPortCvs : colorWallCvs, 0, 0);
    }
    if (bwAlpha > 0.01) {
      ctx.globalAlpha = bwAlpha;
      ctx.drawImage(revealStyle === "colored" ? colPortCvs : bwPortCvs, 0, 0);
    }
    ctx.restore();

    if (elapsed < 2.6) {
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 2.6);
      drawCloseUpVectorWords(currentZoom);
    }
    ctx.globalAlpha = 1;

    // Italic top-center poetic caption
    if (elapsed > 2.2) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.9, (elapsed - 2.2) * 0.6) * (stageNum >= 6 ? 0.55 : 1);
      ctx.font = `italic 500 ${Math.max(16, Math.min(26, vw * 0.045))}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#faf5ff";
      ctx.fillText("every word, a different language...", vw / 2, 74);
      ctx.restore();
    }

    // Stage 4-7: Glowing Cursor Spotlight & Language Tooltip
    if (spotAlpha > 0.05) {
      let cx, cy;
      if (userCursor && cursorFade > 0) {
        cx = userCursor.x; cy = userCursor.y;
        cursorFade -= dt * 0.2;
      } else {
        const t = (elapsed - 10.5) * 0.35;
        const keys = [anchors.eye, anchors.lips, anchors.ring, anchors.hair];
        const idx = Math.floor(t) % 4, nxt = (idx + 1) % 4, frac = t - Math.floor(t);
        const s = frac * frac * (3 - 2 * frac);
        cx = (keys[idx][0] + (keys[nxt][0] - keys[idx][0]) * s) * vw;
        cy = (keys[idx][1] + (keys[nxt][1] - keys[idx][1]) * s) * vh;
      }

      const spotR = Math.min(vw, vh) * 0.22;
      ctx.save();
      ctx.globalAlpha = spotAlpha;
      ctx.beginPath(); ctx.arc(cx, cy, spotR, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(colPortCvs, 0, 0);
      const bloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, spotR);
      bloom.addColorStop(0, "rgba(252, 211, 77, 0.45)");
      bloom.addColorStop(0.5, "rgba(244, 114, 182, 0.22)");
      bloom.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bloom;
      ctx.fillRect(cx - spotR, cy - spotR, spotR * 2, spotR * 2);
      ctx.restore();

      // Pointer Cursor + Language Tooltip
      ctx.save();
      ctx.globalAlpha = spotAlpha;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx + 5, cy + 12);
      ctx.lineTo(cx + 11, cy + 15); ctx.closePath();
      ctx.fill(); ctx.stroke();

      const wordInfo = findWordAt(cx, cy);
      const tipText = `${wordInfo.lang} - ${wordInfo.phrase}`;
      ctx.font = `600 11.5px Inter, "Noto Sans", sans-serif`;
      const tw = ctx.measureText(tipText).width + 18;
      const tx = Math.min(vw - tw - 10, Math.max(10, cx + 14));
      const ty = Math.min(vh - 120, Math.max(85, cy + 18));
      ctx.fillStyle = "rgba(18, 12, 24, 0.88)";
      roundBox(ctx, tx, ty, tw, 26, 7); ctx.fill();
      ctx.strokeStyle = "rgba(244, 114, 182, 0.55)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.textBaseline = "middle";
      ctx.fillText(tipText, tx + 9, ty + 13);
      ctx.restore();
    }

    drawTimeline(tlProg, tlLbl);
    requestAnimationFrame(animate);
  }

  function resizeAll() {
    vw = window.innerWidth; vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = vw * dpr; canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildTypographyWalls();
  }

  function resetReplay() {
    elapsed = 0; finalShown = false; playing = true;
    $("btnPause").innerHTML = "&#10074;&#10074; Pause";
    const ov = $("finalMessageOverlay");
    ov.classList.remove("visible"); ov.classList.add("hidden");
  }

  function bindUI() {
    $("densityRange").value = density; $("densityVal").textContent = density;
    $("btnPlay").onclick = () => { playing = true; };
    $("btnPause").onclick = () => {
      playing = !playing;
      $("btnPause").innerHTML = playing ? "&#10074;&#10074; Pause" : "&#9654; Resume";
    };
    $("btnReplay").onclick = resetReplay;
    $("btnZoomIn").onclick = () => { manualZoom = Math.min(3.0, manualZoom + 0.25); };
    $("btnZoomOut").onclick = () => { manualZoom = Math.max(0.6, manualZoom - 0.25); };

    $("btnFullscreen").onclick = () => {
      const el = document.documentElement;
      if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
      else (document.exitFullscreen || (() => {})).call(document);
    };

    $("btnCustomize").onclick = () => $("customDrawer").classList.toggle("hidden");
    $("btnCloseDrawer").onclick = () => $("customDrawer").classList.add("hidden");

    $("photoInput").onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        uploadedImg = img; URL.revokeObjectURL(url);
        $("btnRemovePhoto").classList.remove("hidden");
        buildTypographyWalls(); resetReplay();
      };
      img.src = url;
    };

    $("btnRemovePhoto").onclick = () => {
      uploadedImg = null; $("photoInput").value = "";
      $("btnRemovePhoto").classList.add("hidden");
      buildTypographyWalls(); resetReplay();
    };

    $("audioInput").onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      if (audioEl) audioEl.pause();
      audioEl = new Audio(URL.createObjectURL(file));
      audioEl.loop = true; audioEl.volume = parseFloat($("volRange").value); audioEl.muted = isMuted;
      audioEl.play().catch(() => {});
      $("btnMute").classList.remove("hidden"); $("audioExtra").classList.remove("hidden");
    };
    $("btnMute").onclick = () => { isMuted = !isMuted; if (audioEl) audioEl.muted = isMuted; $("btnMute").innerHTML = isMuted ? "&#128263;" : "&#128266;"; };
    $("btnAudioPlay").onclick = () => { if (audioEl) audioEl.paused ? audioEl.play() : audioEl.pause(); };
    $("volRange").oninput = e => { if (audioEl) audioEl.volume = parseFloat(e.target.value); };

    $("msgInput").oninput = e => { $("finalMessageText").innerHTML = e.target.value.replace(/</g, "&lt;").replace(/\n/g, "<br/>"); };
    $("langSelect").onchange = e => { langMode = e.target.value; buildTypographyWalls(); };
    $("paletteSelect").onchange = e => { paletteKey = e.target.value; buildTypographyWalls(); };
    $("revealStyle").onchange = e => { revealStyle = e.target.value; };
    $("bgColorInput").oninput = e => { bgColor = e.target.value; document.body.style.background = bgColor; buildTypographyWalls(); };
    $("densityRange").oninput = e => { density = parseInt(e.target.value, 10); $("densityVal").textContent = density; buildTypographyWalls(); };
    $("speedRange").oninput = e => { speedMul = parseFloat(e.target.value); $("speedVal").textContent = speedMul.toFixed(1) + "x"; };
    $("brightnessRange").oninput = e => { brightnessAdj = parseInt(e.target.value, 10); $("brightVal").textContent = brightnessAdj; buildTypographyWalls(); };
    $("contrastRange").oninput = e => { contrastAdj = parseFloat(e.target.value); $("contrastVal").textContent = contrastAdj.toFixed(1); buildTypographyWalls(); };
    $("featureBoost").onchange = e => { featureBoost = e.target.checked; buildTypographyWalls(); };

    canvas.addEventListener("mousemove", e => { userCursor = { x: e.clientX, y: e.clientY }; cursorFade = 3.0; });
    canvas.addEventListener("touchmove", e => {
      if (e.touches[0]) { userCursor = { x: e.touches[0].clientX, y: e.touches[0].clientY }; cursorFade = 3.5; }
    }, { passive: true });
    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      manualZoom = Math.max(0.6, Math.min(3.0, manualZoom + (e.deltaY < 0 ? 0.12 : -0.12)));
    }, { passive: false });
  }

  bindUI();
  resizeAll();
  window.addEventListener("resize", resizeAll);
  requestAnimationFrame(animate);
})();
