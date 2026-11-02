/* ==========================================================================
   barcode-core.js — linear + stacked barcode encoders.

   Implements the symbologies shown in the product's Create Barcode dialog:
   Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, GS1-128, ISBN,
   Data Matrix. Each encoder returns a boolean bitmap; a shared renderer draws
   it with configurable foreground, background, guard bars and human-readable
   text, plus the scannability score shown in the live preview.

   No dependencies. Specs: ISO/IEC 15417 (Code 128), ISO/IEC 16388 (Code 39),
   ISO/IEC 15420 (EAN/UPC), ISO/IEC 16086 (Data Matrix).
   ========================================================================== */
(function (global) {
  "use strict";

  /* ------------------------------------------------------------------ helpers */
  /** Append a bitmap string such as "1010" to a module array. */
  function pushBits(bits, pattern) {
    for (var i = 0; i < pattern.length; i++) bits.push(pattern[i] === "1" ? 1 : 0);
  }

  /* ------------------------------------------------------------------ Code 128
   107 patterns. Each is 6 modules wide (3 bars + 3 spaces) except stop = 7.
   Value = (bar1, space1, bar2, space2, bar3, space3) widths; digit = the
   table index. The last entry (106) is the stop character.               */
  var C128 = [
    [2,1,2,2,2,2], [2,2,2,1,2,2], [2,2,2,2,2,1], [1,2,1,2,2,3],
    [1,2,1,3,2,2], [1,3,1,2,2,2], [1,2,2,2,1,3], [1,2,2,3,1,2],
    [1,3,2,2,1,2], [2,2,1,2,1,3], [2,2,1,3,1,2], [2,3,1,2,1,2],
    [1,1,2,2,3,2], [1,2,2,1,3,2], [1,2,2,2,3,1], [1,1,3,2,2,2],
    [1,2,3,1,2,2], [1,2,3,2,2,1], [2,2,3,2,1,1], [2,2,1,1,3,2],
    [2,2,1,2,3,1], [2,1,3,2,1,2], [2,2,3,1,1,2], [3,1,2,1,3,1],
    [3,1,1,2,2,2], [3,2,1,1,2,2], [3,2,1,2,2,1], [3,1,2,2,1,2],
    [3,2,2,1,1,2], [3,2,2,2,1,1], [2,1,2,1,2,3], [2,1,2,3,2,1],
    [2,3,2,1,2,1], [1,1,1,3,2,3], [1,3,1,1,2,3], [1,3,1,3,2,1],
    [1,1,2,3,1,3], [1,3,2,1,1,3], [1,3,2,3,1,1], [2,1,1,3,1,3],
    [2,3,1,1,1,3], [2,3,1,3,1,1], [1,1,2,1,3,3], [1,1,2,3,3,1],
    [1,3,2,1,3,1], [1,1,3,1,2,3], [1,1,3,3,2,1], [1,3,3,1,2,1],
    [3,1,3,1,2,1], [2,1,1,3,3,1], [2,3,1,1,3,1], [2,1,3,1,1,3],
    [2,1,3,3,1,1], [2,1,3,1,3,1], [3,1,1,1,2,3], [3,1,1,3,2,1],
    [3,3,1,1,2,1], [3,1,2,1,1,3], [3,1,2,3,1,1], [3,3,2,1,1,1],
    [3,1,4,1,1,1], [2,2,1,4,1,1], [4,3,1,1,1,1], [1,1,1,2,2,4],
    [1,1,1,4,2,2], [1,2,1,1,2,4], [1,2,1,4,2,1], [1,4,1,1,2,2],
    [1,4,1,2,2,1], [1,1,2,2,1,4], [1,1,2,4,1,2], [1,2,2,1,1,4],
    [1,2,2,4,1,1], [1,4,2,1,1,2], [1,4,2,2,1,1], [2,4,1,2,1,1],
    [2,2,1,1,1,4], [4,1,3,1,1,1], [2,4,1,1,1,2], [1,3,4,1,1,1],
    [1,1,1,2,4,2], [1,2,1,1,4,2], [1,2,1,2,4,1], [1,1,4,2,1,2],
    [1,2,4,1,1,2], [1,2,4,2,1,1], [4,1,1,2,1,2], [4,2,1,1,1,2],
    [4,2,1,2,1,1], [2,1,2,1,4,1], [2,1,4,1,2,1], [4,1,2,1,2,1],
    [1,1,1,1,4,3], [1,1,1,3,4,1], [1,3,1,1,4,1], [1,1,4,1,1,3],
    [1,1,4,3,1,1], [4,1,1,1,1,3], [4,1,1,3,1,1], [1,1,3,1,4,1],
    [1,1,4,1,3,1], [3,1,1,1,4,1], [4,1,1,1,3,1], [2,1,1,4,1,2],
    [2,1,1,2,1,4], [2,1,1,2,3,2], [2,3,3,1,1,1,2]
  ];
  // start codes: A=103, B=104, C=105 ; code-set shift/change codes
  var C128_START_A = 103, C128_START_B = 104, C128_START_C = 105;
  var C128_CODE_A = 101, C128_CODE_B = 100, C128_CODE_C = 99;
  var C128_SHIFT = 98, C128_FNC1 = 102, C128_FNC2 = 97, C128_FNC3 = 96,
      C128_FNC4 = 102;

  /**
   * Encodes text into Code 128 symbol values, choosing code sets the way
   * ISO/IEC 15417 recommends:
   *   - 4+ leading digits            -> start C
   *   - a control character first     -> start A
   *   - otherwise                    -> start B
   *   - 4+ digits inside A/B         -> switch to C (and back)
   *   - lowercase inside A           -> switch to B
   */
  function code128Values(text) {
    var s = String(text);
    var out = [];
    var i = 0;
    var set;

    function digitRun(from) {
      var n = 0;
      while (from + n < s.length && /\d/.test(s[from + n])) n++;
      return n;
    }
    function hasLower(from) {
      for (var k = from; k < s.length; k++) {
        var c = s.charCodeAt(k);
        if (c >= 97 && c <= 122) return true;
      }
      return false;
    }
    function hasControl(from) {
      for (var k = from; k < s.length; k++) {
        var c = s.charCodeAt(k);
        if (c < 32 && c !== 9 && c !== 10 && c !== 13) return true;
      }
      return false;
    }

    var lead = digitRun(0);
    if (lead >= 4 && lead % 2 === 0) { set = "C"; out.push(C128_START_C); }
    else if (hasControl(0) && !hasLower(0)) { set = "A"; out.push(C128_START_A); }
    else { set = "B"; out.push(C128_START_B); }

    while (i < s.length) {
      if (set === "C") {
        var run = digitRun(i);
        if (run === 0) {
          out.push(C128_CODE_B);
          set = "B";
          continue;
        }
        if (run % 2 === 1) {
          // An odd number of digits: code C cannot encode the trailing one.
          // Leave C for B, encode the remaining digit there, then come back.
          out.push(C128_CODE_B);
          set = "B";
          continue;
        }
        while (i + 1 < s.length && /\d/.test(s[i]) && /\d/.test(s[i + 1])) {
          out.push(parseInt(s.substr(i, 2), 10));
          i += 2;
        }
        continue;
      }

      // set A or B
      var ch = s[i];
      var code = ch.charCodeAt(0);
      if (set === "A" && code >= 97 && code <= 122) {
        out.push(C128_CODE_B); set = "B"; continue;
      }
      if (set === "B" && code < 32 && code !== 9 && code !== 10 && code !== 13) {
        out.push(C128_CODE_A); set = "A"; continue;
      }
      var d = digitRun(i);
      if (d >= 4) {
        // Switch to C only for an even-length run; C cannot encode a lone digit.
        if (d % 2 === 0) {
          out.push(C128_CODE_C);
          set = "C";
          continue;
        }
      }
      if (set === "A") {
        out.push(code < 32 ? code + 64 : code - 32);
      } else {
        out.push(code - 32);
      }
      i++;
    }
    return out;
  }

  /** ISO/IEC 15417 checksum: start + sum(value[i] * (i+1)), modulo 103. */
  function code128Checksum(values) {
    var sum = 0;
    for (var i = 0; i < values.length; i++) sum += values[i] * (i + 1);
    return sum % 103;
  }

  function encodeCode128(text) {
    var values = code128Values(text);
    values.push(code128Checksum(values));
    values.push(106); // stop character
    return expandPatterns(values, C128);
  }

  function expandPatterns(values, table) {
    var bits = [];
    for (var i = 0; i < values.length; i++) {
      var widths = table[values[i]];
      if (!widths) continue;
      for (var w = 0; w < widths.length; w++) {
        var dark = w % 2 === 0; // even index = bar, odd = space
        for (var k = 0; k < widths[w]; k++) bits.push(dark ? 1 : 0);
      }
    }
    return bits;
  }

  /* ------------------------------------------------------------------ Code 39
   44 characters. Wide = 3 modules, narrow = 1. Nine elements (5 bars, 4 spaces),
   bar/space alternating starting with a bar, each character separated by an
   inter-character space.                                                  */
  var C39_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*";
  var C39_BITS = [
    "000110100", "100100001", "001100001", "101100000", "000110001", "100110000",
    "001110000", "000100101", "100100100", "001100100", "000011101", "100010001",
    "001010001", "101000000", "000010101", "100010100", "001010100", "000110100",
    "100010000", "001010000", "000100010", "100100010", "001100010", "000110010",
    "100010010", "001010010", "100000100", "001000001", "100000010", "001000010",
    "000000100", "100000000", "001000000", "000100000", "100010000", "001010000",
    "000100100", "100001000", "001001000", "000100010", "100000100", "001000100",
    "000001000", "100000010", "001000010", "000100001", "100001000"
  ];

  function encodeCode39(text) {
    var up = String(text).toUpperCase();
    var bits = [];
    function push(pattern) {
      for (var i = 0; i < pattern.length; i++) bits.push(pattern[i] === "1" ? 1 : 0);
    }
    push("0"); // leading quiet mark
    push(C39_BITS[C39_CHARS.indexOf("*")]);
    bits.push(0); // inter-character gap
    up.split("").forEach(function (ch) {
      var idx = C39_CHARS.indexOf(ch);
      if (idx < 0) idx = 0;
      push(C39_BITS[idx]);
      bits.push(0);
    });
    push(C39_BITS[C39_CHARS.indexOf("*")]);
    return bits;
  }

  /* ------------------------------------------------------- EAN / UPC family
   L/G/R encodings of the digits, plus the standard guard patterns.       */
  // Keyed by the digit CHARACTER: these tables are looked up with d[i], not i.
  var EAN_L = { "0": "0001101", "1": "0011001", "2": "0010011", "3": "0111101", "4": "0100011",
                "5": "0110001", "6": "0101111", "7": "0111011", "8": "0110111", "9": "0001011" };
  var EAN_G = { "0": "0100111", "1": "0110011", "2": "0011011", "3": "0100001", "4": "0011101",
                "5": "0111001", "6": "0000101", "7": "0010001", "8": "0001001", "9": "0010111" };
  var EAN_R = { "0": "1110010", "1": "1100110", "2": "1101100", "3": "1000010", "4": "1011100",
                "5": "1001110", "6": "1010000", "7": "1000100", "8": "1001000", "9": "1110100" };
  var EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
                    "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

  /** Modulo-10 check digit used by EAN/UPC/ISBN. */
  function upcCheckDigit(digits) {
    var sum = 0;
    var rev = digits.split("").reverse();
    for (var i = 0; i < rev.length; i++) {
      var d = parseInt(rev[i], 10);
      sum += (i % 2 === 0) ? d * 3 : d;
    }
    return String((10 - (sum % 10)) % 10);
  }

  function normalizeNumeric(text, wantLen, totalLen) {
    var d = String(text).replace(/\D/g, "");
    if (wantLen && d.length === wantLen - 1) d += upcCheckDigit(d);
    if (totalLen && d.length < totalLen) {
      while (d.length < totalLen) d += upcCheckDigit(d);
      d = d.slice(0, totalLen);
    }
    return d;
  }

  function encodeEAN13(text) {
    var d = normalizeNumeric(text, 13);
    if (d.length !== 13) return { bits: [], invalid: true, reason: "EAN-13 needs 12 or 13 digits" };
    var parity = EAN_PARITY[parseInt(d[0], 10)];
    var bits = [];
    pushBits(bits, "101");
    // left half: 6 digits, each in L or G per the first-digit parity pattern
    for (var i = 0; i < 6; i++) {
      var table = parity[i] === "L" ? EAN_L : EAN_G;
      pushBits(bits, table[d[i]]);
    }
    pushBits(bits, "01010");
    // right half: always R
    for (var j = 0; j < 6; j++) pushBits(bits, EAN_R[d[7 + j]]);
    pushBits(bits, "101");
    return { bits: bits, text: d[0] + " " + d.slice(1, 7) + " " + d.slice(7), plain: d };
  }

  function encodeEAN8(text) {
    var d = normalizeNumeric(text, 8);
    if (d.length !== 8) return { bits: [], invalid: true, reason: "EAN-8 needs 7 or 8 digits" };
    var bits = [];
    pushBits(bits, "101");
    for (var i = 0; i < 4; i++) pushBits(bits, EAN_L[d[i]]);
    pushBits(bits, "01010");
    for (var j = 0; j < 4; j++) pushBits(bits, EAN_R[d[4 + j]]);
    pushBits(bits, "101");
    return { bits: bits, text: d.slice(0, 4) + " " + d.slice(4), plain: d };
  }

  function encodeUPCA(text) {
    var d = normalizeNumeric(text, 12);
    if (d.length !== 12) return { bits: [], invalid: true, reason: "UPC-A needs 11 or 12 digits" };
    var ean = encodeEAN13("0" + d);
    if (ean.invalid) return ean;
    return { bits: ean.bits, text: ean.text, plain: d };
  }

  function encodeUPCE(text) {
    var d = normalizeNumeric(text, 8);
    if (d.length !== 8) return { bits: [], invalid: true, reason: "UPC-E needs 7 or 8 digits" };
    var parity = EAN_PARITY[parseInt(d[0], 10)];
    // number system 0 only, per UPC-E spec
    if (d[0] !== "0") return { bits: [], invalid: true, reason: "UPC-E must start with 0" };
    var digits = d.slice(1, 7);          // 6 manufacturer digits
    var check = d[7];
    var bits = [];
    pushBits(bits, "101");
    for (var i = 0; i < 6; i++) {
      var table = parity[i + 1] === "L" ? EAN_L : EAN_G;
      pushBits(bits, table[digits[i]]);
    }
    pushBits(bits, "010101");
    // explicit mapping for the 6-digit UPC-E expansion
    var expansion = upceExpansion(digits);
    for (var k = 0; k < 6; k++) pushBits(bits, EAN_R[expansion[k]]);
    return { bits: bits, text: d[0] + " " + d.slice(1, 7) + " " + check, plain: d };
  }

  function upceExpansion(d6) {
    switch (d6[5]) {
      case "0": case "1": case "2":
        return [d6[0], d6[1], d6[5], "0", "0", d6[2]];
      case "3":
        return [d6[0], d6[1], d6[2], "0", "0", "0"];
      case "4":
        return [d6[0], d6[1], d6[2], d6[3], "0", "0"];
      default:
        return [d6[0], d6[1], d6[2], d6[3], d6[4], d6[4]];
    }
  }

  /* --------------------------------------------------------------- ITF-14
   Interleaved 2 of 5: pairs of digits, 5 bars/5 spaces, digits interleaved. */
  var ITF_PATTERNS = { "0": "NNNWWN", "1": "WNNWWN", "2": "NWNNWN", "3": "WWNNWN", "4": "NNWWNW",
                       "5": "WNNWNW", "6": "NWNNWW", "7": "WWNNNW", "8": "NNWWNN", "9": "WNWWNN" };

  function encodeITF14(text) {
    var d = normalizeNumeric(text, 14);
    if (d.length !== 14) return { bits: [], invalid: true, reason: "ITF-14 needs 13 or 14 digits" };
    var bits = [];
    pushBits(bits, "101");    // start (bar, space, bar)
    pushBits(bits, "01010");  // narrow start pattern within the first digit
    for (var i = 0; i < 14; i += 2) {
      var a = ITF_PATTERNS[d[i]];
      var b = ITF_PATTERNS[d[i + 1]];
      for (var k = 0; k < 5; k++) {
        bits.push(a[k] === "W" ? 1 : 0);
        bits.push(b[k] === "W" ? 1 : 0);
      }
    }
    // ITF stop = wide bar, narrow space, narrow bar, narrow bar  -> 1 0 1 1
    pushBits(bits, "1011");
    return { bits: bits, text: d, plain: d };
  }

  /* ---------------------------------------------------------------- GS1-128
   Code 128 with a leading FNC1 (value 102) — the GS1 application indicator. */
  /**
   * GS1-128 (formerly EAN/UCC-128).
   *
   * The payload is a series of Application Identifiers, each written in
   * parentheses: "(01)09521234543213(10)ABC123". Every field but the last
   * is terminated by the group separator (FNC1, value 102) so the scanner
   * knows where a variable-length field ends.
   */
  function encodeGS1128(text) {
    var raw = String(text).trim();
    if (!raw) {
      return { bits: [], invalid: true, reason: "GS1-128: enter at least one Application Identifier" };
    }
    var ais = raw.match(/\(\d{2,4}\)/g);
    if (!ais) {
      return {
        bits: [],
        invalid: true,
        reason: "GS1-128: add at least one Application Identifier, e.g. (01)09521234543213"
      };
    }
    if (ais.length > 8) {
      return {
        bits: [],
        invalid: true,
        reason: "GS1-128 supports up to 8 Application Identifiers"
      };
    }

    // split the payload at the AI boundaries
    var parts = [];
    var re = /\(\d{2,4}\)/g;
    var last = 0, m;
    while ((m = re.exec(raw)) !== null) {
      parts.push({ ai: m[0], body: raw.slice(last, m.index) });
      last = m.index + m[0].length;
    }
    parts.push({ ai: "", body: raw.slice(last) });

    // FNC1 in the first position marks the symbol as GS1-128
    var values = [C128_FNC1];
    parts.forEach(function (part, i) {
      var chunk = code128Values(part.body);
      for (var k = 0; k < chunk.length; k++) values.push(chunk[k]);
      // terminate every field but the last with the group separator
      if (i < parts.length - 1) values.push(C128_FNC1);
    });

    values.push(code128Checksum(values));
    values.push(106); // stop character
    return {
      bits: expandPatterns(values, C128),
      text: raw,
      plain: raw,
      values: values
    };
  }

  /* ------------------------------------------------------------------ ISBN
   ISBN-13 (978/979 prefix) encoded as EAN-13, with the human-readable form
   grouped in the conventional way.                                       */
  function encodeISBN(text) {
    var raw = String(text).replace(/[^0-9Xx]/g, "");
    var d;
    if (raw.length === 10) {
      // ISBN-10 -> ISBN-13
      var core = "978" + raw.slice(0, 9);
      var sum = 0;
      for (var i = 0; i < 12; i++) sum += (i % 2 === 0 ? 1 : 3) * parseInt(core[i], 10);
      var chk = (10 - (sum % 10)) % 10;
      d = core + chk;
    } else {
      d = normalizeNumeric(raw, 13);
    }
    if (d.length !== 13 || (d.slice(0, 3) !== "978" && d.slice(0, 3) !== "979")) {
      return { bits: [], invalid: true, reason: "ISBN needs a 978/979 prefix" };
    }
    var ean = encodeEAN13(d);
    if (ean.invalid) return ean;
    return {
      bits: ean.bits,
      text: "978-" + d.slice(3, 4) + "-" + d.slice(4, 8) + "-" + d.slice(8, 12) + "-" + d.slice(12),
      plain: d
    };
  }

  /* ------------------------------------------------------------ Data Matrix
   The ECC-200 encoder lives in its own module (dm-core.js) because the
   symbol assembly and Reed-Solomon maths are substantial on their own. */
  function encodeDataMatrix(text) {
    if (!window.DMCode) {
      return { bits: [], invalid: true, reason: "Data Matrix engine is not loaded" };
    }
    var r = window.DMCode.encode(text);
    if (r.invalid) return r;
    return {
      bits: r.bits,
      size: r.size,
      matrix: r.matrix,
      text: r.text,
      plain: r.plain,
      isMatrix: true
    };
  }

  /* --------------------------------------------------------------- registry */
  var SYMBOLOGIES = {
    code128: {
      label: "Code 128",
      encode: function (t) { return { bits: encodeCode128(t), text: String(t) }; }
    },
    code39: {
      label: "Code 39",
      encode: function (t) { return { bits: encodeCode39(t), text: String(t).toUpperCase() }; }
    },
    ean13: { label: "EAN-13", encode: encodeEAN13 },
    ean8: { label: "EAN-8", encode: encodeEAN8 },
    upca: { label: "UPC-A", encode: encodeUPCA },
    upce: { label: "UPC-E", encode: encodeUPCE },
    itf14: { label: "ITF-14", encode: encodeITF14 },
    gs1128: { label: "GS1-128", encode: encodeGS1128 },
    isbn: { label: "ISBN", encode: encodeISBN },
    datamatrix: { label: "Data Matrix", encode: encodeDataMatrix }
  };

  /* ---------------------------------------------------------------- render
   Draws a linear symbol into a canvas context, with quiet zone, guard bars and
   optional human-readable text.                                            */
  function renderLinear(ctx, result, opts) {
    opts = opts || {};
    var fg = opts.foreground || "#000000";
    var bg = opts.background || "#ffffff";
    var transparent = !!opts.transparent;
    var quiet = opts.quietZone == null ? 10 : opts.quietZone;
    var showText = opts.showText !== false;
    var margin = opts.margin == null ? 10 : opts.margin;
    var cell = opts.cellSize || opts.moduleWidth || 2;
    var height = opts.height || 100;

    var bits = result.bits || [];
    var w = (bits.length + quiet * 2) * cell;
    var h = height + margin * 2 + (showText ? 22 : 0);

    ctx.clearRect(0, 0, w, h);
    if (!transparent) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = fg;
    // one filled rectangle per dark module so the bar edges stay crisp
    var x = quiet * cell;
    for (var i = 0; i < bits.length; i++) {
      if (bits[i]) ctx.fillRect(x, margin, cell, height);
      x += cell;
    }
    if (showText && result.text) {
      ctx.fillStyle = fg;
      ctx.font = "600 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(result.text, w / 2, h - 8);
    }
    return { width: w, height: h };
  }

  function renderMatrix(ctx, result, opts) {
    opts = opts || {};
    var fg = opts.foreground || "#000000";
    var bg = opts.background || "#ffffff";
    var transparent = !!opts.transparent;
    var quiet = opts.quietZone == null ? 2 : opts.quietZone;
    var size = result.size;
    var cell = opts.cellSize || 6;
    var w = (size + quiet * 2) * cell;
    var h = w;

    ctx.clearRect(0, 0, w, h);
    if (!transparent) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = fg;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var on = result.matrix
          ? result.matrix[r][c]
          : result.bits[r * size + c];
        if (on) {
          ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
    return { width: w, height: h };
  }

  /** Scannability heuristic surfaced in the live preview. */
  function score(result, opts) {
    opts = opts || {};
    if (!result || result.invalid) return { level: "none", label: "No Scannable", pct: 0 };
    if (result.matrix) {
      var mc = (opts.background && opts.foreground)
        ? contrastRatio(opts.foreground, opts.background)
        : 21;
      var mScore = Math.min(1, Math.max(0, (mc - 1) / 20));
      var mpct = Math.max(0.05, Math.min(0.98, 0.18 + mScore * 0.78));
      if (mpct > 0.82) return { level: "high", label: "High Scannability", pct: mpct };
      if (mpct > 0.52) return { level: "medium", label: "Medium Scannability", pct: mpct };
      return { level: "low", label: "Low Scannability", pct: mpct };
    }
    // Linear symbologies: contrast dominates, then symbol width. A barcode
    // with a low contrast ratio simply will not scan, so the ratio has to
    // carry most of the weight.
    var len = (result.bits || []).length;
    var contrast = (opts.background && opts.foreground)
      ? contrastRatio(opts.foreground, opts.background)
      : 21;
    // map the WCAG contrast ratio (1..21) onto 0..1
    var cScore = Math.min(1, Math.max(0, (contrast - 1) / 20));
    var wScore = Math.min(1, len / 120);
    var pct = 0.12 + cScore * 0.66 + wScore * 0.22;
    if (len < 20) pct -= 0.3;
    pct = Math.max(0, Math.min(0.98, pct));
    if (pct > 0.82) return { level: "high", label: "High Scannability", pct: pct };
    if (pct > 0.52) return { level: "medium", label: "Medium Scannability", pct: pct };
    return { level: "low", label: "Low Scannability", pct: Math.max(0.05, pct) };
  }

  function contrastRatio(fg, bg) {
    var lum = function (hex) {
      var c = hex.replace("#", "");
      var r = parseInt(c.slice(0, 2), 16) / 255;
      var g = parseInt(c.slice(2, 4), 16) / 255;
      var b = parseInt(c.slice(4, 6), 16) / 255;
      var f = function (v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    var a = lum(fg), b = lum(bg);
    var hi = Math.max(a, b), lo = Math.min(a, b);
    return (hi + 0.05) / (lo + 0.05);
  }

  global.BarcodeCore = {
    SYMBOLOGIES: SYMBOLOGIES,
    encode: function (type, text) {
      var s = SYMBOLOGIES[type];
      if (!s) return { invalid: true, reason: "Unknown symbology: " + type };
      try {
        return s.encode(text);
      } catch (e) {
        return { invalid: true, reason: e.message };
      }
    },
    renderLinear: renderLinear,
    renderMatrix: renderMatrix,
    score: score,
    upcCheckDigit: upcCheckDigit
  };
})(typeof window !== "undefined" ? window : this);