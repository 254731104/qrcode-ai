/* ============================================================================
 * export-core.js — zero-dependency export engine
 * Formats: PNG · JPG · WEBP · PDF · EPS · SVG · print
 *
 * PDF  : hand-written minimal PDF 1.4 with the canvas JPEG embedded as a
 *        /DCTDecode image XObject (no third-party library, no jsPDF).
 * EPS  : ASCII PostScript level-2, vector rectangles. Colours are emitted as
 *        0–1 floats (PostScript setrgbcolor does NOT accept hex strings).
 * WEBP : canvas.toBlob("image/webp") with graceful PNG fallback detection.
 *
 * Public API (window.ExportCore):
 *   .FORMATS                       format metadata table
 *   .download(blob, filename)      trigger a real browser download
 *   .toBlob(canvas, mime, q)       Promise<Blob>
 *   .flatten(canvas, bgHex)        new opaque canvas (JPEG/PDF need no alpha)
 *   .makePdf(jpegBytes, w, h, o)   Blob  (application/pdf)
 *   .eps.hexToRgb01(hex)           "0.000 0.000 0.000"
 *   .eps.document(rects, o)        string (application/postscript)
 *   .eps.fromModules(get, size, o) string — QR / DataMatrix matrices
 *   .eps.fromBars(bars, o)         string — linear barcodes
 *   .print(canvas, o)              open print dialog
 *   .run(canvas, format, opts)     Promise<{format, filename}> — 7-way router
 * ==========================================================================*/
(function (global) {
  "use strict";

  var FORMATS = {
    png:   { ext: "png",  mime: "image/png",              label: "PNG",  raster: true },
    jpg:   { ext: "jpg",  mime: "image/jpeg",             label: "JPG",  raster: true },
    webp:  { ext: "webp", mime: "image/webp",             label: "WEBP", raster: true },
    pdf:   { ext: "pdf",  mime: "application/pdf",        label: "PDF",  raster: true },
    eps:   { ext: "eps",  mime: "application/postscript", label: "EPS",  vector: true },
    svg:   { ext: "svg",  mime: "image/svg+xml",          label: "SVG",  vector: true },
    print: { ext: "html", mime: "text/html",              label: "Print", print: true }
  };

  var ALIASES = { jpeg: "jpg", jpe: "jpg", picture: "png", printer: "print" };

  function canon(f) {
    var k = String(f || "").toLowerCase();
    if (ALIASES[k]) k = ALIASES[k];
    return FORMATS[k] ? k : null;
  }

  function toast(msg, kind) {
    if (typeof global.toast === "function") { global.toast(msg, kind || "success"); }
    else if (kind === "error" && typeof console !== "undefined") { console.warn(msg); }
  }

  /* ------------------------------------------------------------------ utils */
  function normalizeHex(hex, fallback) {
    if (typeof hex !== "string") return fallback;
    var h = hex.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(h)) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-f]{6}$/i.test(h)) return fallback;
    return "#" + h.toLowerCase();
  }

  function hexToRgb01(hex) {
    var h = normalizeHex(hex, "#000000").slice(1);
    var r = parseInt(h.slice(0, 2), 16) / 255;
    var g = parseInt(h.slice(2, 4), 16) / 255;
    var b = parseInt(h.slice(4, 6), 16) / 255;
    return [r, g, b];
  }

  /* PostScript floats: always 0–1, never a hex string, never an integer. */
  function psColor(hex) {
    var c = hexToRgb01(hex);
    return [c[0].toFixed(3), c[1].toFixed(3), c[2].toFixed(3)].join(" ");
  }

  function psNum(n) {
    var v = Math.round(n * 1000) / 1000;
    return String(v);
  }

  function latin1(str) {
    var a = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 0xff;
    return a;
  }

  function concatBytes(list) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].length;
    var out = new Uint8Array(total), p = 0;
    for (i = 0; i < list.length; i++) { out.set(list[i], p); p += list[i].length; }
    return out;
  }

  /* -------------------------------------------------------------- downloads */
  /* Indirection so tests can stub the sink: api.download === public .download */
  function save(blob, filename) {
    if (typeof api.download === "function") return api.download(blob, filename);
    return download(blob, filename);
  }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function toBlob(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error("canvas.toBlob failed for " + mime)); return; }
        resolve(blob);
      }, mime, quality == null ? undefined : quality);
    });
  }

  function readBytes(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = function () { reject(fr.error || new Error("readAsArrayBuffer failed")); };
      fr.readAsArrayBuffer(blob);
    });
  }

  /* JPEG (and therefore our PDF image) has no alpha channel: paint a solid
     background under the source before encoding. */
  function flatten(canvas, bgHex) {
    var out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    var ctx = out.getContext("2d");
    ctx.fillStyle = bgHex || "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out;
  }

  /* -------------------------------------------------------------------- PDF */
  /* Minimal but fully valid PDF 1.4:
       1 0 obj  Catalog
       2 0 obj  Pages
       3 0 obj  Page (MediaBox + XObject resource + Contents)
       4 0 obj  content stream  "q w 0 0 h x y cm /Im0 Do Q"
       5 0 obj  Image XObject (DeviceRGB, 8bpc, /DCTDecode = raw JPEG bytes)
     Offsets are computed in bytes so the xref table is exact. */
  function makePdf(jpeg, iw, ih, opts) {
    opts = opts || {};
    var MARGIN = opts.margin != null ? opts.margin : 36;   // 36pt = 1/2 inch
    var MAXW = opts.maxWidth != null ? opts.maxWidth : 523.28;   // A4 − 2×36
    var MAXH = opts.maxHeight != null ? opts.maxHeight : 769.89; // A4 − 2×36
    var scale = Math.min(MAXW / iw, MAXH / ih);
    if (opts.maxScale) scale = Math.min(scale, opts.maxScale);
    var w = iw * scale, h = ih * scale;
    var pw = w + MARGIN * 2, ph = h + MARGIN * 2;
    var f2 = function (n) { return String(Math.round(n * 100) / 100); };

    var content = "q\n" + f2(w) + " 0 0 " + f2(h) + " " + f2(MARGIN) + " " + f2(MARGIN) +
      " cm\n/Im0 Do\nQ\n";

    var objs = [];
    objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    objs[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
    objs[3] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + f2(pw) + " " + f2(ph) + "]" +
      " /Resources << /XObject << /Im0 5 0 R >> /ProcSet [/PDF /ImageC] >>" +
      " /Contents 4 0 R >>";
    objs[4] = "<< /Length " + content.length + " >>\nstream\n" + content + "endstream";

    var parts = [];
    var len = 0;
    function add(bytes) { parts.push(bytes); len += bytes.length; }
    var off = [];

    add(latin1("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
    for (var i = 1; i <= 4; i++) {
      off[i] = len;
      add(latin1(i + " 0 obj\n" + objs[i] + "\nendobj\n"));
    }
    off[5] = len;
    add(latin1("5 0 obj\n<< /Type /XObject /Subtype /Image /Width " + iw + " /Height " + ih +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpeg.length + " >>\nstream\n"));
    add(jpeg);
    add(latin1("\nendstream\nendobj\n"));

    var xrefPos = len;
    var pad = function (n) { var s = String(n); while (s.length < 10) s = "0" + s; return s; };
    var x = "xref\n0 6\n" + pad(0) + " 65535 f \n";
    for (i = 1; i <= 5; i++) x += pad(off[i]) + " 00000 n \n";
    add(latin1(x));
    add(latin1("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n"));

    return new Blob([concatBytes(parts)], { type: FORMATS.pdf.mime });
  }

  /* -------------------------------------------------------------------- EPS */
  function epsDocument(rects, o) {
    o = o || {};
    var unit = o.unit || 1;
    var cols = o.width || 0;
    var rows = o.height || cols;
    var W = cols * unit, H = rows * unit;
    var brand = (window.SITE_CONFIG && window.SITE_CONFIG.brandName) || "";
  var title = (o.title || (brand + " export")).replace(/[()\\]/g, " ");

    var lines = [];
    lines.push("%!PS-Adobe-3.0 EPSF-3.0");
    lines.push("%%Creator: " + ((window.SITE_CONFIG && window.SITE_CONFIG.brandName) || ""));
    lines.push("%%Title: " + title);
    lines.push("%%BoundingBox: 0 0 " + psNum(W) + " " + psNum(H));
    lines.push("%%LanguageLevel: 2");
    lines.push("%%EndComments");

    if (o.background && !o.transparentBackground) {
      lines.push(psColor(o.background) + " setrgbcolor");
      lines.push("newpath 0 0 moveto " + psNum(W) + " 0 rlineto 0 " + psNum(H) +
        " rlineto " + psNum(-W) + " 0 rlineto closepath fill");
    }

    lines.push(psColor(o.foreground || "#000000") + " setrgbcolor");
    lines.push("gsave");
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      var x = r[0] * unit;
      var y = H - (r[1] + r[3]) * unit;          // flip: PostScript origin is bottom-left
      var w = r[2] * unit;
      var h = r[3] * unit;
      lines.push("newpath " + psNum(x) + " " + psNum(y) + " moveto " + psNum(w) +
        " 0 rlineto 0 " + psNum(h) + " rlineto " + psNum(-w) + " 0 rlineto closepath fill");
    }
    lines.push("grestore");
    lines.push("showpage");
    lines.push("%%EOF");
    return lines.join("\n") + "\n";
  }

  /* Merge horizontally adjacent dark modules into single rectangles: smaller
     vector output, identical rendering. */
  function fromModules(get, size, o) {
    o = o || {};
    var margin = o.margin || 0;
    var rects = [];
    for (var r = 0; r < size; r++) {
      var c = 0;
      while (c < size) {
        if (!get(r, c)) { c++; continue; }
        var start = c;
        while (c < size && get(r, c)) c++;
        rects.push([start + margin, r + margin, c - start, 1]);
      }
    }
    return epsDocument(rects, {
      unit: o.unit || 8,
      width: size + margin * 2,
      height: size + margin * 2,
      foreground: o.foreground,
      background: o.background,
      transparentBackground: o.transparentBackground,
      title: o.title
    });
  }

  /* Linear barcodes: bars are [x, width] module pairs, full height. */
  function fromBars(bars, o) {
    o = o || {};
    var margin = o.margin || 0;
    var rects = bars.map(function (b) { return [b[0] + margin, 0, b[1], o.height || o.rows || 1]; });
    var rows = (o.rows || 1) + (o.textHeight || 0);
    return epsDocument(rects, {
      unit: o.unit || 4,
      width: (o.width || 0) + margin * 2,
      height: rows + (o.bottomMargin || 0) * 2,
      foreground: o.foreground,
      background: o.background,
      transparentBackground: o.transparentBackground,
      title: o.title
    });
  }

  /* ------------------------------------------------------------------ print */
  function printImage(canvas, o) {
    o = o || {};
    var url = canvas.toDataURL("image/png");
    var frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    document.body.appendChild(frame);
    var doc = frame.contentDocument;
    var title = (o.title || (window.SITE_CONFIG && window.SITE_CONFIG.brandName) || "").replace(/[<>&]/g, "");
    doc.open();
    doc.write(
      "<!doctype html><html><head><meta charset='utf-8'><title>" + title + "</title><style>" +
      "@page{margin:12mm}" +
      "html,body{margin:0;padding:0;background:#fff}" +
      ".sheet{display:flex;flex-direction:column;align-items:center;justify-content:center;" +
      "height:100vh;font:500 13px/1.4 -apple-system,Segoe UI,Arial,sans-serif;color:#111}" +
      ".sheet img{max-width:70mm;max-height:70mm;image-rendering:pixelated;display:block}" +
      ".sheet p{margin:10px 0 0;font-size:12px;letter-spacing:.02em}" +
      "@media print{.sheet{height:auto}}" +
      "</style></head><body><div class='sheet'><img id='p' src='" + url + "' alt=''>" +
      (o.caption ? "<p>" + String(o.caption).replace(/[<>&]/g, "") + "</p>" : "") +
      "</div></body></html>"
    );
    doc.close();
    var done = false;
    var fire = function () {
      if (done) return;
      done = true;
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch (e) { /* popup blocked / headless — nothing to print to */ }
      setTimeout(function () { frame.remove(); }, 1000);
    };
    var img = doc.getElementById("p");
    if (img && !img.complete) { img.onload = fire; img.onerror = fire; }
    setTimeout(fire, 400);
    return true;
  }

  /* -------------------------------------------------------------- 7-way run */
  /**
   * @param {HTMLCanvasElement} canvas  source canvas (may be null for vector-only formats)
   * @param {string} format             png|jpg|webp|pdf|eps|svg|print
   * @param {object} opts
   *   name          base filename (no extension)
   *   background    opaque fill used by jpg/pdf/eps (default #ffffff)
   *   foreground    EPS ink colour (default #000000)
   *   quality       JPEG/WEBP quality 0–1 (default 0.94)
   *   transparent   keep alpha (PNG/WEBP/SVG only; ignored by jpg/pdf)
   *   svg           SVG source string, or a function returning one
   *   eps           {kind:'modules'|'bars', ...} vector recipe (see buildEps)
   */
  function run(canvas, format, opts) {
    opts = opts || {};
    var key = canon(format);
    if (!key) return Promise.reject(new Error("unknown format: " + format));
    var name = opts.name || ("qrcode-ai-" + Date.now());

    if (key === "print") {
      if (!canvas) return Promise.reject(new Error("print needs a canvas"));
      printImage(canvas, { title: opts.title, caption: opts.caption });
      return Promise.resolve({ format: key, filename: name });
    }

    if (key === "svg") {
      var svg = typeof opts.svg === "function" ? opts.svg() : opts.svg;
      if (!svg) return Promise.reject(new Error("SVG export needs opts.svg"));
      save(new Blob([svg], { type: FORMATS.svg.mime }), name + ".svg");
      toast("SVG downloaded — infinitely scalable", "success");
      return Promise.resolve({ format: key, filename: name + ".svg" });
    }

    if (key === "eps") {
      var text = buildEps(canvas, opts);
      if (!text) return Promise.reject(new Error("EPS export needs opts.eps or opts.svgFn"));
      save(new Blob([text], { type: FORMATS.eps.mime }), name + ".eps");
      toast("EPS downloaded — vector format for print", "success");
      return Promise.resolve({ format: key, filename: name + ".eps" });
    }

    if (!canvas) return Promise.reject(new Error(key.toUpperCase() + " export needs a canvas"));

    var bg = normalizeHex(opts.background, "#ffffff");
    var quality = opts.quality == null ? 0.94 : opts.quality;

    if (key === "pdf") {
      var src = flatten(canvas, bg);
      return toBlob(src, "image/jpeg", quality)
        .then(readBytes)
        .then(function (bytes) {
          var blob = makePdf(bytes, src.width, src.height, opts.pdf);
          save(blob, name + ".pdf");
          toast("PDF downloaded — print-ready", "success");
          return { format: key, filename: name + ".pdf" };
        });
    }

    if (key === "jpg") {
      var jsrc = flatten(canvas, bg);
      return toBlob(jsrc, "image/jpeg", quality).then(function (blob) {
        save(blob, name + ".jpg");
        toast("JPG downloaded", "success");
        return { format: key, filename: name + ".jpg" };
      });
    }

    if (key === "webp") {
      return toBlob(canvas, "image/webp", quality).then(function (blob) {
        if (blob.type !== "image/webp") {
          // Browser lacks WEBP encoding: fall back instead of shipping PNG bytes
          // with a .webp extension.
          return toBlob(canvas, "image/png").then(function (png) {
            save(png, name + ".png");
            toast("WEBP unsupported here — PNG downloaded instead", "error");
            return { format: "png", filename: name + ".png", fallback: true };
          });
        }
        save(blob, name + ".webp");
        toast("WEBP downloaded", "success");
        return { format: key, filename: name + ".webp" };
      });
    }

    return toBlob(canvas, "image/png").then(function (blob) {
      save(blob, name + ".png");
      toast("PNG downloaded", "success");
      return { format: key, filename: name + ".png" };
    });
  }

  /* EPS recipe resolution.
     opts.eps = { kind:'modules', get(r,c), size, margin }   → QR / DataMatrix
              | { kind:'bars', bars:[[x,w],...], width, rows } → linear barcode
     If a caller only has SVG, we can still emit EPS from the same rect set by
     supplying kind:'rects' with a plain rectangle list. */
  function buildEps(canvas, opts) {
    var e = opts.eps || null;
    var fg = normalizeHex(opts.foreground, "#000000");
    var bg = normalizeHex(opts.background, "#ffffff");

    if (e && e.kind === "modules" && typeof e.get === "function") {
      return fromModules(e.get, e.size, {
        margin: e.margin || 0,
        unit: e.unit || 8,
        foreground: fg,
        background: bg,
        transparentBackground: !!opts.transparent,
        title: opts.title
      });
    }
    if (e && e.kind === "bars" && e.bars) {
      return fromBars(e.bars, {
        margin: e.margin || 0,
        width: e.width,
        rows: e.rows || 1,
        textHeight: e.textHeight || 0,
        bottomMargin: e.bottomMargin || 0,
        unit: e.unit || 4,
        foreground: fg,
        background: bg,
        transparentBackground: !!opts.transparent,
        title: opts.title
      });
    }
    if (e && e.kind === "rects" && e.rects) {
      return epsDocument(e.rects, {
        unit: e.unit || 1,
        width: e.width,
        height: e.height,
        foreground: fg,
        background: bg,
        transparentBackground: !!opts.transparent,
        title: opts.title
      });
    }
    return null;
  }

  var api = {
    FORMATS: FORMATS,
    canon: canon,
    download: download,
    toBlob: toBlob,
    readBytes: readBytes,
    flatten: flatten,
    makePdf: makePdf,
    hexToRgb01: hexToRgb01,
    psColor: psColor,
    normalizeHex: normalizeHex,
    print: printImage,
    run: run,
    eps: {
      document: epsDocument,
      fromModules: fromModules,
      fromBars: fromBars
    }
  };
  api.download = download;
  global.ExportCore = api;
})(window);
