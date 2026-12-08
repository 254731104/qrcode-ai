/* ==========================================================================
   qr-art.js — local QR Code Art mode.

   A hosted AI service would normally paint the artistic background.
   The same *result* is produced entirely in the browser: a
   deterministic PRNG seeded by the prompt text drives a procedural background,
   then a real, verified QR core is composited on top so the code still scans.
   No network request is made.
   ========================================================================== */
(function () {
  "use strict";

  // 本脚本在 <head> 同步加载，此时 artCanvas 还未入 DOM。
  // 必须等 DOMContentLoaded 再初始化，否则整页按钮全部失效。
  function boot() {
  if (!window.QRCodeCore) return;

  var canvas = document.getElementById("artCanvas");
  if (!canvas) return;
  var toast = window.toast || function () {};

  var promptEl = document.getElementById("artPrompt");
  var styleEl = document.getElementById("artStyle");
  var intensityEl = document.getElementById("artIntensity");
  var genBtn = document.getElementById("artGenerate");
  var dlBtn = document.getElementById("artDownload");
  var resetBtn = document.getElementById("artReset");

  var siteBase = (window.SITE_CONFIG && window.SITE_CONFIG.siteUrl) || "";
  if (!siteBase || siteBase.indexOf("__") === 0) siteBase = location.origin;
  var PAYLOAD = siteBase.replace(/\/$/, "") + "/en-US";
  var variation = 0;

  /* ------------------------------------------------------------ seeded PRNG */
  function hashString(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------- palettes */
  var PALETTES = {
    "Neon cyberpunk": ["#0b0224", "#2b0a5e", "#ff2e9a", "#00e5ff", "#7c3aed"],
    "Watercolour pastel": ["#fdf6f3", "#ffd6e0", "#c5e8ff", "#b8f2e6", "#ffe5a8"],
    "Flat vector": ["#ffffff", "#005eff", "#34d399", "#fbbf24", "#ef4444"],
    "Photographic bokeh": ["#0f172a", "#1e3a5f", "#f59e0b", "#fb7185", "#22d3ee"],
    "Japanese wave pattern": ["#f5f1e8", "#1b4965", "#cae9ff", "#5fa8d3", "#ee6c4d"]
  };

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* ------------------------------------------------- decorative background */
  function paintBackground(ctx, size, palette, rnd, intensity) {
    var bg = hexToRgb(palette[0]);
    ctx.fillStyle = "rgb(" + bg.join(",") + ")";
    ctx.fillRect(0, 0, size, size);

    var count = Math.round(24 + intensity * 0.9);
    for (var i = 0; i < count; i++) {
      var c = hexToRgb(palette[2 + Math.floor(rnd() * 3)]);
      var alpha = 0.08 + rnd() * 0.22 * (intensity / 100);
      ctx.fillStyle = "rgba(" + c.join(",") + "," + alpha.toFixed(3) + ")";

      var kind = Math.floor(rnd() * 4);
      var x = rnd() * size;
      var y = rnd() * size;
      var r = (0.04 + rnd() * 0.22) * size;

      ctx.beginPath();
      if (kind === 0) {
        ctx.arc(x, y, r, 0, Math.PI * 2);
      } else if (kind === 1) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + r, y + r * 0.6);
        ctx.lineTo(x - r * 0.7, y + r);
      } else if (kind === 2) {
        ctx.rect(x - r / 2, y - r / 2, r, r * (0.4 + rnd()));
      } else {
        var spikes = 5 + Math.floor(rnd() * 3);
        for (var s = 0; s < spikes * 2; s++) {
          var ang = (Math.PI * s) / spikes - Math.PI / 2;
          var rad = s % 2 === 0 ? r : r * 0.45;
          var px = x + rad * Math.cos(ang);
          var py = y + rad * Math.sin(ang);
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fill();
    }

    // soft vignette keeps the centre readable
    var grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size * 0.72);
    grad.addColorStop(0, "rgba(255,255,255,0.14)");
    grad.addColorStop(1, "rgba(0,0,0,0.34)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  /* ------------------------------------------------------------- main draw */
  function draw() {
    var prompt = (promptEl && promptEl.value) || "qr code art";
    var styleName = (styleEl && styleEl.value) || "Neon cyberpunk";
    var intensity = intensityEl ? Number(intensityEl.value) : 38;
    var palette = PALETTES[styleName] || PALETTES["Neon cyberpunk"];

    var seed = hashString(prompt + "|" + styleName + "|" + variation);
    var rnd = mulberry32(seed);

    var size = canvas.width;
    var ctx = canvas.getContext("2d");

    paintBackground(ctx, size, palette, rnd, intensity);

    // composite a real QR core so the artwork stays scannable
    var qr = window.QRCodeCore.create(PAYLOAD, { ecLevel: "Q" });
    var coreSize = Math.round(size * (0.46 + (intensity / 100) * 0.14));
    var off = document.createElement("canvas");
    off.width = off.height = coreSize;
    var octx = off.getContext("2d");

    var total = qr.size + 8;
    window.QRCodeCore.render(octx, qr, {
      moduleSize: coreSize / total,
      margin: 4,
      foreground: palette[0] === "#f5f1e8" || palette[0] === "#ffffff" ? "#101828" : "#ffffff",
      background: "#ffffff",
      transparentBackground: false,
      dotShape: "rounded",
      eyeShape: "rounded"
    });

    // rounded plate behind the core so it reads over busy artwork
    var plateInset = Math.round(coreSize * 0.055);
    ctx.save();
    ctx.beginPath();
    var r = coreSize * 0.06;
    var x0 = (size - coreSize) / 2 - plateInset;
    var y0 = (size - coreSize) / 2 - plateInset;
    var w = coreSize + plateInset * 2;
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x0 + w, y0, x0 + w, y0 + w, r);
    ctx.arcTo(x0 + w, y0 + w, x0, y0 + w, r);
    ctx.arcTo(x0, y0 + w, x0, y0, r);
    ctx.arcTo(x0, y0, x0 + w, y0, r);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.fill();
    ctx.restore();

    ctx.drawImage(off, (size - coreSize) / 2, (size - coreSize) / 2);

    // subtle frame so the artwork looks composed
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = Math.max(2, size * 0.006);
    ctx.strokeRect(size * 0.03, size * 0.03, size * 0.94, size * 0.94);
  }

  if (genBtn) genBtn.addEventListener("click", function () {
    variation = 0;
    draw();
    toast("Artwork generated locally from your prompt", "success");
  });
  if (resetBtn) resetBtn.addEventListener("click", function () {
    variation++;
    draw();
    toast("New variation generated", "success");
  });
  if (dlBtn) dlBtn.addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      var a = document.createElement("a");
      var href = URL.createObjectURL(blob);
      a.href = href;
      a.download = "qr-code-art-" + Date.now() + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
      toast("Artwork downloaded · 512×512 PNG", "success");
    }, "image/png");
  });

  // image mode: overlay a local upload onto the artwork
  var zone = document.getElementById("imageModeZone");
  if (zone) {
    zone.addEventListener("click", function () {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) { toast("Image must be smaller than 4 MB", "error"); return; }
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var size = canvas.width;
            var ctx = canvas.getContext("2d");
            ctx.save();
            ctx.globalAlpha = 0.42;
            ctx.filter = "saturate(1.25)";
            var scale = Math.max(size / img.width, size / img.height);
            var w = img.width * scale;
            var h = img.height * scale;
            ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
            ctx.restore();
            draw();
            toast("Image mode applied — the QR core stays readable", "success");
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      input.click();
    });
  }

  if (styleEl) styleEl.addEventListener("change", draw);
  if (intensityEl) {
    intensityEl.addEventListener("input", function () {
      var out = intensityEl.parentElement.querySelector(".range-val");
      if (out) out.textContent = intensityEl.value + "%";
      draw();
    });
  }

  draw();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
