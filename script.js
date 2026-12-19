    const bwg = bwPortCvs.getContext("2d");
    const cpg = colPortCvs.getContext("2d");

    cg.fillStyle = bgColor; cg.fillRect(0, 0, vw, vh);
    bwg.fillStyle = "#000"; bwg.fillRect(0, 0, vw, vh);
    cpg.fillStyle = "#000"; cpg.fillRect(0, 0, vw, vh);

    const fontStr = `600 ${fontSize.toFixed(1)}px "Cormorant Garamond", "Noto Sans", Georgia, serif`;
    [cg, bwg, cpg].forEach(g => { g.font = fontStr; g.textBaseline = "middle"; });

    wordGrid = [];
    renderedWordCount = 0;

    for (let y = rowH * 0.5; y < vh; y += rowH) {
      let x = -12;
      while (x < vw + 20) {
        const isCenterHero = Math.abs(x - vw * 0.5) < 70 && Math.abs(y - vh * 0.5) < rowH * 1.2;
        const pair = isCenterHero ? ["ENGLISH", "I love you"] : activePhrases[renderedWordCount % activePhrases.length];
        const [lang, phrase] = pair;
        const w = cg.measureText(phrase).width;

        // Half-lavender/pink, half-gold gradient like reference
        const grad = cg.createLinearGradient(x, y, x + w, y);
        grad.addColorStop(0, cols[0]);
        grad.addColorStop(0.5, cols[1]);
        grad.addColorStop(1, cols[2]);
        cg.fillStyle = grad;
        cg.globalAlpha = 0.72 + ((renderedWordCount % 5) * 0.06);
        cg.fillText(phrase, x, y);

        cpg.fillStyle = grad;
        cpg.fillText(phrase, x, y);

        bwg.fillStyle = "#ffffff";
        bwg.fillText(phrase, x, y);

        wordGrid.push({ x, y, w, h: rowH, lang, phrase });
        renderedWordCount++;
        x += w + fontSize * 0.42;
      }
    }
    cg.globalAlpha = 1;
    $("wordCount").textContent = `Words: ${renderedWordCount.toLocaleString()}`;

    // Pixel-accurate Brightness & Edge Masking for crisp B&W & Spotlight Color Portraits
    const src = computePhotoLuminance(vw, vh);
    const lums = new Float32Array(vw * vh);
    for (let i = 0; i < vw * vh; i++) {
      const k = i * 4;
      let v = (0.299 * src[k] + 0.587 * src[k + 1] + 0.114 * src[k + 2]) / 255;
      v = ((v - 0.5) * contrastAdj + 0.5) + (brightnessAdj / 100);
      lums[i] = Math.max(0, Math.min(1, v));
    }

    const bwImg = bwg.getImageData(0, 0, vw, vh);
    const cpImg = cpg.getImageData(0, 0, vw, vh);
    const bd = bwImg.data, cd = cpImg.data;

    for (let y = 1; y < vh - 1; y++) {
      for (let x = 1; x < vw - 1; x++) {
        const idx = y * vw + x;
        let lum = lums[idx];
        if (featureBoost) {
          const edge = Math.abs(lums[idx + 1] - lums[idx - 1]) + Math.abs(lums[idx + vw] - lums[idx - vw]);
          lum = Math.min(1, lum + edge * 0.65);
        }
        const p = idx * 4;
        const m = Math.pow(lum, 0.9);
        bd[p] = bd[p] * m; bd[p + 1] = bd[p + 1] * m; bd[p + 2] = bd[p + 2] * m;
        const cm = Math.min(1, m * 1.25 + 0.12);
        cd[p] = cd[p] * cm; cd[p + 1] = cd[p + 1] * cm; cd[p + 2] = cd[p + 2] * cm;
      }
    }
    bwg.putImageData(bwImg, 0, 0);
    cpg.putImageData(cpImg, 0, 0);
  }

  function findWordAt(x, y) {
    for (let i = 0; i < wordGrid.length; i++) {
      const w = wordGrid[i];
      if (x >= w.x && x <= w.x + w.w && Math.abs(y - w.y) <= w.h * 0.6) return w;
    }
    return wordGrid[Math.floor(Math.random() * wordGrid.length)] || { lang: "HINDI", phrase: "मैं तुमसे प्यार करता हूँ" };
  }

  function roundBox(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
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
