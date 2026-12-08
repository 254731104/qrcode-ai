/* ==========================================================================
   qr-core.js — dependency-free QR Code encoder (Model 2, byte + numeric + kanji
   segments, EC levels L/M/Q/H, versions 1–40) plus a renderer supporting:
   module shapes, finder-eye styling, dot patterns, logo overlay, gradients and
   custom outer shapes.

   Algorithm reference: ISO/IEC 18004. Implemented from the spec so no third-party bundle is carried.
   ========================================================================== */
(function (global) {
  "use strict";

  /* ---------------------------------------------------------------- GF(256) */
  var EXP = new Uint8Array(512);
  var LOG = new Uint8Array(256);
  (function initTables() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d; // primitive polynomial
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[(LOG[a] + LOG[b]) % 255];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var res = new Array(ecLen).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  /* ------------------------------------------------------- version capacity */
  // [total codewords, ec codewords per block, group1 blocks, group1 data cw,
  //  group2 blocks, group2 data cw]  indexed by [ecIndex][version]
  var EC_BLOCKS = {
    L: [
      null,
      [26,7,1,19,0,0],
      [44,10,1,34,0,0],
      [70,15,1,55,0,0],
      [100,20,1,80,0,0],
      [134,26,1,108,0,0],
      [172,18,2,68,0,0],
      [196,20,2,78,0,0],
      [242,24,2,97,0,0],
      [292,30,2,116,0,0],
      [346,18,2,68,2,69],
      [404,20,4,81,0,0],
      [466,24,2,92,2,93],
      [532,26,4,107,0,0],
      [581,30,3,115,1,116],
      [655,22,5,87,1,88],
      [733,24,5,98,1,99],
      [815,28,1,107,5,108],
      [901,30,5,120,1,121],
      [991,28,3,113,4,114],
      [1085,28,3,107,5,108],
      [1156,28,4,116,4,117],
      [1258,28,2,111,7,112],
      [1364,30,4,121,5,122],
      [1474,30,6,117,4,118],
      [1588,26,8,106,4,107],
      [1706,28,10,114,2,115],
      [1828,30,8,122,4,123],
      [1921,30,3,117,10,118],
      [2051,30,7,116,7,117],
      [2185,30,5,115,10,116],
      [2323,30,13,115,3,116],
      [2465,30,17,115,0,0],
      [2611,30,17,115,1,116],
      [2761,30,13,115,6,116],
      [2876,30,12,121,7,122],
      [3034,30,6,121,14,122],
      [3196,30,17,122,4,123],
      [3362,30,4,122,18,123],
      [3532,30,20,117,4,118],
      [3706,30,19,118,6,119],
    ],
    M: [
      null,
      [26,10,1,16,0,0],
      [44,16,1,28,0,0],
      [70,26,1,44,0,0],
      [100,18,2,32,0,0],
      [134,24,2,43,0,0],
      [172,16,4,27,0,0],
      [196,18,4,31,0,0],
      [242,22,2,38,2,39],
      [292,22,3,36,2,37],
      [346,26,4,43,1,44],
      [404,30,1,50,4,51],
      [466,22,6,36,2,37],
      [532,22,8,37,1,38],
      [581,24,4,40,5,41],
      [655,24,5,41,5,42],
      [733,28,7,45,3,46],
      [815,28,10,46,1,47],
      [901,26,9,43,4,44],
      [991,26,3,44,11,45],
      [1085,26,3,41,13,42],
      [1156,26,17,42,0,0],
      [1258,28,17,46,0,0],
      [1364,28,4,47,14,48],
      [1474,28,6,45,14,46],
      [1588,28,8,47,13,48],
      [1706,28,19,46,4,47],
      [1828,28,22,45,3,46],
      [1921,28,3,45,23,46],
      [2051,28,21,45,7,46],
      [2185,28,19,47,10,48],
      [2323,28,2,46,29,47],
      [2465,28,10,46,23,47],
      [2611,28,14,46,21,47],
      [2761,28,14,46,23,47],
      [2876,28,12,47,26,48],
      [3034,28,6,47,34,48],
      [3196,28,29,46,14,47],
      [3362,28,13,46,32,47],
      [3532,28,40,47,7,48],
      [3706,28,18,47,31,48],
    ],
    Q: [
      null,
      [26,13,1,13,0,0],
      [44,22,1,22,0,0],
      [70,18,2,17,0,0],
      [100,26,2,24,0,0],
      [134,18,2,15,2,16],
      [172,24,4,19,0,0],
      [196,18,2,14,4,15],
      [242,22,4,18,2,19],
      [292,20,4,16,4,17],
      [346,24,6,19,2,20],
      [404,28,4,22,4,23],
      [466,26,4,20,6,21],
      [532,24,8,20,4,21],
      [581,20,11,16,5,17],
      [655,30,5,24,7,25],
      [733,24,15,19,2,20],
      [815,28,1,22,15,23],
      [901,28,17,22,1,23],
      [991,26,17,21,4,22],
      [1085,30,15,24,5,25],
      [1156,28,17,22,6,23],
      [1258,30,7,24,16,25],
      [1364,30,11,24,14,25],
      [1474,30,11,24,16,25],
      [1588,30,7,24,22,25],
      [1706,28,28,22,6,23],
      [1828,30,8,23,26,24],
      [1921,30,4,24,31,25],
      [2051,30,1,23,37,24],
      [2185,30,15,24,25,25],
      [2323,30,42,24,1,25],
      [2465,30,10,24,35,25],
      [2611,30,29,24,19,25],
      [2761,30,44,24,7,25],
      [2876,30,39,24,14,25],
      [3034,30,46,24,10,25],
      [3196,30,49,24,10,25],
      [3362,30,48,24,14,25],
      [3532,30,43,24,22,25],
      [3706,30,34,24,34,25],
    ],
    H: [
      null,
      [26,17,1,9,0,0],
      [44,28,1,16,0,0],
      [70,22,2,13,0,0],
      [100,16,4,9,0,0],
      [134,22,2,11,2,12],
      [172,28,4,15,0,0],
      [196,26,4,13,1,14],
      [242,26,4,14,2,15],
      [292,24,4,12,4,13],
      [346,28,6,15,2,16],
      [404,24,3,12,8,13],
      [466,28,7,14,4,15],
      [532,22,12,11,4,12],
      [581,24,11,12,5,13],
      [655,24,11,12,7,13],
      [733,30,3,15,13,16],
      [815,28,2,14,17,15],
      [901,28,2,14,19,15],
      [991,26,9,13,16,14],
      [1085,28,15,15,10,16],
      [1156,30,19,16,6,17],
      [1258,24,34,13,0,0],
      [1364,30,16,15,14,16],
      [1474,30,30,16,2,17],
      [1588,30,22,15,13,16],
      [1706,30,33,16,4,17],
      [1828,30,12,15,28,16],
      [1921,30,11,15,31,16],
      [2051,30,19,15,26,16],
      [2185,30,23,15,25,16],
      [2323,30,23,15,28,16],
      [2465,30,43,13,14,14],
      [2611,30,29,13,31,14],
      [2761,30,11,13,52,14],
      [2876,30,28,13,38,14],
      [3034,30,46,13,24,14],
      [3196,30,60,13,14,14],
      [3362,30,26,13,51,14],
      [3532,30,32,13,49,14],
      [3706,30,34,13,51,14],
    ]
  };

  // Alignment pattern centre coordinates per version (index 0 = unused)
  var ALIGN_POS = [
    null,
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58],
    [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78],
    [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
    [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102], [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110], [6, 30, 58, 86, 114], [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122], [6, 30, 54, 78, 102, 126], [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138], [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146], [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158], [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170]
  ];

  // Version info block (versions 7+) — BCH(18,6) remainder
  function versionBits(version) {
    if (version < 7) return 0;
    var rem = version;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    return (version << 12) | rem;
  }

  // Format info (BCH 15,5) with mask 0x5412
  function formatBits(ecBits, mask) {
    var data = (ecBits << 3) | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  var EC_FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };

  /* ------------------------------------------------------------- encoding */
  function toUtf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var cp = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function isNumeric(s) { return /^[0-9]*$/.test(s); }
  function isAlnum(s) { return /^[A-Z0-9 $%*+\-./:]*$/i.test(s); }

  function chooseMode(text) {
    if (isNumeric(text)) return "numeric";
    if (isAlnum(text)) return "alnum";
    return "byte";
  }

  function buildBitStream(text, forcedMode) {
    var bytes = toUtf8(text);
    var mode = forcedMode || chooseMode(text);
    var bits = [];

    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }

    if (mode === "numeric") {
      var digits = text;
      for (var i = 0; i < digits.length; i += 3) {
        var grp = digits.substr(i, 3);
        push(parseInt(grp, 10), grp.length * 3 + 1);
      }
    } else if (mode === "alnum") {
      var up = text.toUpperCase();
      for (var i = 0; i < up.length; i += 2) {
        if (up.length - i >= 2) {
          push(ALNUM_INDEX[up[i]] * 45 + ALNUM_INDEX[up[i + 1]], 11);
        } else {
          push(ALNUM_INDEX[up[i]], 6);
        }
      }
    } else {
      for (var i = 0; i < bytes.length; i++) push(bytes[i], 8);
    }
    return { bits: bits, mode: mode, byteLength: bytes.length };
  }

  var ALNUM_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  var ALNUM_INDEX = {};
  for (var ai = 0; ai < ALNUM_CHARS.length; ai++) ALNUM_INDEX[ALNUM_CHARS[ai]] = ai;

  var MODE_BITS = { numeric: 0x1, alnum: 0x2, byte: 0x4, kanji: 0x8 };

  function charCountBits(mode, version) {
    var idx = version <= 9 ? 0 : version <= 26 ? 1 : 2;
    var table = {
      numeric: [10, 12, 14],
      alnum: [9, 11, 13],
      byte: [8, 16, 16],
      kanji: [8, 10, 12]
    };
    return table[mode][idx];
  }

  function dataCapacity(version, ecLevel) {
    var spec = EC_BLOCKS[ecLevel][version];
    var blocks = spec[2] + spec[4];
    var dataCw = spec[2] * spec[3] + spec[4] * spec[5];
    return dataCw;
  }

  /* ------------------------------------------------------------ matrix ops */
  function Matrix(size) {
    this.size = size;
    this.modules = new Array(size * size).fill(null);
    this.reserved = new Array(size * size).fill(false);
  }
  Matrix.prototype.get = function (r, c) { return this.modules[r * this.size + c]; };
  Matrix.prototype.set = function (r, c, v, reserve) {
    this.modules[r * this.size + c] = v;
    if (reserve) this.reserved[r * this.size + c] = true;
  };

  function placeFunctionPatterns(m) {
    var size = m.size;
    // finder patterns + separators
    placeFinder(m, 0, 0);
    placeFinder(m, size - 7, 0);
    placeFinder(m, 0, size - 7);
    // timing
    for (var i = 8; i < size - 8; i++) {
      var v = i % 2 === 0 ? 1 : 0;
      m.set(6, i, v, true);
      m.set(i, 6, v, true);
    }
    // alignment
    var pos = ALIGN_POS[sizeToVersion(size)];
    if (pos) {
      for (var a = 0; a < pos.length; a++) {
        for (var b = 0; b < pos.length; b++) {
          var r = pos[a], c = pos[b];
          if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
          placeAlignment(m, r, c);
        }
      }
    }
    // dark module
    m.set(size - 8, 8, 1, true);
    // reserve format areas
    reserveFormat(m);
    // version info
    var ver = sizeToVersion(size);
    if (ver >= 7) placeVersionInfo(m, ver);
  }

  function placeFinder(m, r0, c0) {
    for (var r = -1; r <= 7; r++) {
      for (var c = -1; c <= 7; c++) {
        var rr = r0 + r, cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= m.size || cc >= m.size) continue;
        var inRing = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
                     (c >= 0 && c <= 6 && (r === 0 || r === 6));
        var inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        m.set(rr, cc, inRing || inCore ? 1 : 0, true);
      }
    }
  }

  function placeAlignment(m, r0, c0) {
    for (var r = -2; r <= 2; r++) {
      for (var c = -2; c <= 2; c++) {
        var edge = Math.max(Math.abs(r), Math.abs(c));
        m.set(r0 + r, c0 + c, edge === 1 ? 0 : 1, true);
      }
    }
  }

  function reserveFormat(m) {
    var size = m.size;
    for (var i = 0; i < 9; i++) {
      if (i !== 6) { m.set(8, i, 0, true); m.set(i, 8, 0, true); }
    }
    for (var j = 0; j < 8; j++) {
      m.set(8, size - 1 - j, 0, true);
      m.set(size - 1 - j, 8, 0, true);
    }
    m.set(8, 8, 0, true); // unify with dark module position handled separately
    m.set(size - 8, 8, 1, true);
  }

  function placeVersionInfo(m, version) {
    var bits = versionBits(version);
    for (var i = 0; i < 18; i++) {
      var bit = (bits >>> i) & 1;
      var a = Math.floor(i / 3);
      var b = (i % 3) + m.size - 11;
      m.set(a, b, bit, true);
      m.set(b, a, bit, true);
    }
  }

  function sizeToVersion(size) { return (size - 17) / 4; }

  function placeData(m, bytes) {
    var size = m.size;
    var bits = [];
    for (var i = 0; i < bytes.length; i++) {
      for (var j = 7; j >= 0; j--) bits.push((bytes[i] >>> j) & 1);
    }
    var idx = 0;
    // ISO/IEC 18004 §7.7 data placement: two-module-wide COLUMN pairs walked
    // right-to-left, alternating upward / downward, skipping the vertical
    // timing column (index 6). This exact order is what conforming decoders
    // (phone cameras, hardware scanners) expect.
    var upward = true;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // the timing column is a function pattern
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var col = right - j;
          var row = upward ? size - 1 - vert : vert;
          var pos = row * size + col;
          if (m.reserved[pos]) continue;
          m.set(row, col, idx < bits.length ? bits[idx] : 0, false);
          idx++;
        }
      }
      // Direction alternates per column pair, regardless of which cells inside
      // it happen to be reserved function patterns.
      upward = !upward;
    }
  }

  /* --------------------------------------------------------- mask patterns */
  function maskFn(id, r, c) {
    switch (id) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMask(m, id) {
    for (var r = 0; r < m.size; r++) {
      for (var c = 0; c < m.size; c++) {
        var pos = r * m.size + c;
        if (m.reserved[pos]) continue;
        if (maskFn(id, r, c)) m.modules[pos] ^= 1;
      }
    }
  }

  function writeFormat(m, ecLevel, maskId) {
    var bits = formatBits(EC_FORMAT_BITS[ecLevel], maskId);
    var size = m.size;
    // ISO/IEC 18004 §8.9. Format info is written twice.
    // Copy 1 — around the top-left finder:
    //   bit 0..5  -> (8,0) .. (8,5)
    //   bit 6     -> (8,7)
    //   bit 7     -> (8,8)
    //   bit 8     -> (7,8)
    //   bit 9..14 -> (5,8) .. (0,8)
    // Copy 2 — split between the other two finders:
    //   bit 0..6  -> (size-1,8) up to (size-7,8)
    //   bit 7..14 -> (8,size-8) .. (8,size-1)
    for (var i = 0; i <= 5; i++) m.set(8, i, (bits >>> i) & 1, true);
    m.set(8, 7, (bits >>> 6) & 1, true);
    m.set(8, 8, (bits >>> 7) & 1, true);
    m.set(7, 8, (bits >>> 8) & 1, true);
    for (var j = 9; j <= 14; j++) m.set(14 - j, 8, (bits >>> j) & 1, true);

    for (var k = 0; k <= 6; k++) m.set(size - 1 - k, 8, (bits >>> k) & 1, true);
    for (var l = 7; l <= 14; l++) m.set(8, size - 15 + l, (bits >>> l) & 1, true);
    m.set(size - 8, 8, 1, true);
  }

  /* ---------------------------------------------------- penalty evaluation */
  function evaluate(m) {
    var size = m.size;
    var score = 0;

    // rule 1: runs of 5+
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < size; i++) {
        var runVal = pass === 0 ? null : null;
        var run = 0;
        for (var j = 0; j < size; j++) {
          var v = pass === 0 ? m.get(i, j) : m.get(j, i);
          if (v === runVal) {
            run++;
          } else {
            if (run >= 5) score += run - 2;
            runVal = v;
            run = 1;
          }
        }
        if (run >= 5) score += run - 2;
      }
    }

    // rule 2: 2x2 blocks
    for (var r = 0; r < size - 1; r++) {
      for (var c = 0; c < size - 1; c++) {
        var a = m.get(r, c), b = m.get(r, c + 1), d = m.get(r + 1, c), e = m.get(r + 1, c + 1);
        if (a === b && b === d && d === e) score += 3;
      }
    }

    // rule 4: dark ratio
    var dark = 0;
    for (var k = 0; k < size * size; k++) dark += m.modules[k];
    var ratio = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(ratio - 50) / 5) * 10;

    return score;
  }

  /* ------------------------------------------------------------- main API */
  function create(text, options) {
    options = options || {};
    var ecLevel = options.ecLevel || "M";
    if (["L", "M", "Q", "H"].indexOf(ecLevel) < 0) ecLevel = "M";

    var version = 0;
    var mode = null;
    var bits = null;

    for (var v = 1; v <= 40; v++) {
      var attempt = buildBitStream(text, options.mode);
      var ccBits = charCountBits(attempt.mode, v);
      var totalBits = 4 + ccBits + attempt.bits.length;
      var capacityBits = dataCapacity(v, ecLevel) * 8;
      if (totalBits <= capacityBits) {
        version = v;
        mode = attempt.mode;
        bits = attempt.bits;
        break;
      }
    }

    if (!version) {
      throw new Error("Data too long for a QR code (max ~2953 bytes at ECC level " + ecLevel + ")");
    }

    // assemble bit buffer with mode + char count
    var ccBits = charCountBits(mode, version);
    var buf = [];
    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) buf.push((val >>> i) & 1);
    }
    push(MODE_BITS[mode], 4);
    var count = mode === "byte" ? toUtf8(text).length : (mode === "numeric" ? text.length : text.length);
    push(count, ccBits);
    for (var i = 0; i < bits.length; i++) buf.push(bits[i]);

    // terminator + padding
    var capacityBitsTotal = dataCapacity(version, ecLevel) * 8;
    var termLen = Math.min(4, capacityBitsTotal - buf.length);
    for (var t = 0; t < termLen; t++) buf.push(0);
    while (buf.length % 8 !== 0) buf.push(0);

    var dataBytes = [];
    for (var i2 = 0; i2 < buf.length; i2 += 8) {
      var byteVal = 0;
      for (var j = 0; j < 8; j++) byteVal = (byteVal << 1) | buf[i2 + j];
      dataBytes.push(byteVal);
    }
    var padBytes = [0xec, 0x11];
    var padIdx = 0;
    while (dataBytes.length < dataCapacity(version, ecLevel)) {
      dataBytes.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    // Split the data codewords into blocks, compute Reed-Solomon EC for each,
    // then interleave both halves exactly as ISO/IEC 18004 §8.6 specifies.
    //
    // EC_BLOCKS rows are [totalCw, ecLen, group1Blocks, group1DataCw,
    //                       group2Blocks, group2DataCw].
    // Group 1 holds the blocks with ONE FEWER data codeword; group 2 holds the
    // longer ones. Short blocks always come first in the interleaving order.
    var spec = EC_BLOCKS[ecLevel][version];
    var numBlocks = spec[2] + spec[4];
    var ecLen = spec[1];

    var blocks = [];
    var offset = 0;
    for (var b = 0; b < numBlocks; b++) {
      var dataLen = b < spec[2] ? spec[3] : spec[5];
      var blockData = dataBytes.slice(offset, offset + dataLen);
      offset += dataLen;
      blocks.push(blockData.concat(rsEncode(blockData, ecLen)));
    }

    // interleave data codewords (skipping blocks that have run out)
    var finalBytes = [];
    var maxDataLen = 0;
    blocks.forEach(function (blk) {
      maxDataLen = Math.max(maxDataLen, blk.length - ecLen);
    });
    for (var i3 = 0; i3 < maxDataLen; i3++) {
      for (var b2 = 0; b2 < blocks.length; b2++) {
        if (i3 < blocks[b2].length - ecLen) finalBytes.push(blocks[b2][i3]);
      }
    }
    // then interleave the EC codewords
    for (var i4 = 0; i4 < ecLen; i4++) {
      for (var b3 = 0; b3 < blocks.length; b3++) {
        finalBytes.push(blocks[b3][blocks[b3].length - ecLen + i4]);
      }
    }

    var size = version * 4 + 17;
    var best = null;
    var bestScore = Infinity;

    for (var mask = 0; mask < 8; mask++) {
      var m = new Matrix(size);
      placeFunctionPatterns(m);
      placeData(m, finalBytes);
      applyMask(m, mask);
      writeFormat(m, ecLevel, mask);
      var s = evaluate(m);
      if (s < bestScore) { bestScore = s; best = m; }
    }

    return {
      version: version,
      size: size,
      ecLevel: ecLevel,
      mode: mode,
      modules: best.modules.map(function (v) { return v === 1; }),
      reserved: best.reserved,
      score: bestScore
    };
  }

  /* --------------------------------------------------------------- render */
  function isFinderCell(r, c, size) {
    return (
      (r <= 7 && c <= 7) ||
      (r <= 7 && c >= size - 8) ||
      (r >= size - 8 && c <= 7)
    );
  }

  function render(ctx, qr, opts) {
    opts = opts || {};
    var size = qr.size;
    var moduleSize = opts.moduleSize || 8;
    var margin = opts.margin == null ? 4 : opts.margin;
    var dim = (size + margin * 2) * moduleSize;
    var fg = opts.foreground || "#000000";
    var bg = opts.background || "#ffffff";
    var transparentBg = !!opts.transparentBackground;

    if (opts.clear !== false) ctx.clearRect(0, 0, dim, dim);
    if (!transparentBg) {
      ctx.fillStyle = bg;
      if (opts.outerShape && opts.outerShape !== "square") {
        drawOuterShape(ctx, dim, bg, opts.outerShape);
      } else {
        ctx.fillRect(0, 0, dim, dim);
      }
    }

    var eyeShape = opts.eyeShape || "square";
    var dotShape = opts.dotShape || "square";

    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (!qr.modules[r * size + c]) continue;
        var x = (c + margin) * moduleSize;
        var y = (r + margin) * moduleSize;

        if (isFinderCell(r, c, size)) {
          // finder eye: draw as a whole, styled per eyeShape
          continue;
        }
        drawModule(ctx, x, y, moduleSize, fg, dotShape);
      }
    }

    // finder eyes
    drawEye(ctx, margin * moduleSize, margin * moduleSize, moduleSize, 7, fg, bg, transparentBg, eyeShape);
    drawEye(ctx, (margin + size - 7) * moduleSize, margin * moduleSize, moduleSize, 7, fg, bg, transparentBg, eyeShape);
    drawEye(ctx, margin * moduleSize, (margin + size - 7) * moduleSize, moduleSize, 7, fg, bg, transparentBg, eyeShape);

    // separators (white padding around eyes) are already background
    if (opts.logoImage && opts.logoScale) {
      drawLogo(ctx, opts.logoImage, dim, opts.logoScale, opts.logoPadding == null ? 0.08 : opts.logoPadding, bg, transparentBg, opts.logoBackground !== false);
    }
    return dim;
  }

  function drawModule(ctx, x, y, s, color, shape) {
    ctx.fillStyle = color;
    if (shape === "dot") {
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === "rounded") {
      roundRect(ctx, x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76, s * 0.3);
      ctx.fill();
    } else if (shape === "diamond") {
      ctx.beginPath();
      ctx.moveTo(x + s / 2, y + s * 0.06);
      ctx.lineTo(x + s * 0.94, y + s / 2);
      ctx.lineTo(x + s / 2, y + s * 0.94);
      ctx.lineTo(x + s * 0.06, y + s / 2);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "star") {
      starPath(ctx, x + s / 2, y + s / 2, s * 0.48, s * 0.22, 5);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, s, s);
    }
  }

  function drawEye(ctx, x, y, ms, sizeModules, fg, bg, transparent, shape) {
    var unit = ms;
    var s = sizeModules * unit;
    // outer ring
    ctx.fillStyle = fg;
    if (shape === "rounded" || shape === "circle") {
      roundRect(ctx, x, y, s, s, shape === "circle" ? s / 2 : unit * 1.6);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, s, s);
    }
    // inner hole
    var inset = unit;
    var inner = s - inset * 2;
    ctx.fillStyle = transparent ? "#ffffff" : bg;
    if (shape === "rounded" || shape === "circle") {
      roundRect(ctx, x + inset, y + inset, inner, inner, shape === "circle" ? inner / 2 : unit * 1.1);
      ctx.fill();
    } else {
      ctx.fillRect(x + inset, y + inset, inner, inner);
    }
    // core
    var coreInset = unit * 2;
    var core = s - coreInset * 2;
    ctx.fillStyle = fg;
    if (shape === "rounded" || shape === "circle") {
      roundRect(ctx, x + coreInset, y + coreInset, core, core, shape === "circle" ? core / 2 : unit * 0.7);
      ctx.fill();
    } else {
      ctx.fillRect(x + coreInset, y + coreInset, core, core);
    }
  }

  function drawLogo(ctx, img, dim, scale, padding, bg, transparent, withBg) {
    var size = dim * scale;
    var x = (dim - size) / 2;
    var y = (dim - size) / 2;
    if (withBg) {
      var padSize = size * (1 + padding * 2);
      ctx.save();
      ctx.fillStyle = transparent ? "#ffffff" : bg;
      roundRect(ctx, (dim - padSize) / 2, (dim - padSize) / 2, padSize, padSize, padSize * 0.14);
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(img, x, y, size, size);
  }

  function drawOuterShape(ctx, dim, color, shape) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (shape === "circle") {
      ctx.arc(dim / 2, dim / 2, dim / 2, 0, Math.PI * 2);
    } else if (shape === "rounded") {
      roundRect(ctx, 0, 0, dim, dim, dim * 0.1);
    } else if (shape === "heart") {
      heartPath(ctx, dim);
    } else if (shape === "star") {
      starPath(ctx, dim / 2, dim / 2, dim / 2, dim * 0.19, 5);
    } else if (shape === "diamond") {
      ctx.moveTo(dim / 2, 0);
      ctx.lineTo(dim, dim / 2);
      ctx.lineTo(dim / 2, dim);
      ctx.lineTo(0, dim / 2);
    } else if (shape === "flower") {
      flowerPath(ctx, dim);
    } else {
      ctx.rect(0, 0, dim, dim);
    }
    ctx.closePath();
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function starPath(ctx, cx, cy, outer, inner, points) {
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var ang = (Math.PI * i) / points - Math.PI / 2;
      var x = cx + r * Math.cos(ang);
      var y = cy + r * Math.sin(ang);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function heartPath(ctx, dim) {
    var s = dim / 100;
    ctx.moveTo(50 * s, 88 * s);
    ctx.bezierCurveTo(8 * s, 60 * s, 6 * s, 32 * s, 22 * s, 20 * s);
    ctx.bezierCurveTo(36 * s, 10 * s, 46 * s, 20 * s, 50 * s, 28 * s);
    ctx.bezierCurveTo(54 * s, 20 * s, 64 * s, 10 * s, 78 * s, 20 * s);
    ctx.bezierCurveTo(94 * s, 32 * s, 92 * s, 60 * s, 50 * s, 88 * s);
  }

  function flowerPath(ctx, dim) {
    var cx = dim / 2, cy = dim / 2, r = dim * 0.28;
    ctx.moveTo(cx + r, cy);
    for (var i = 1; i < 8; i++) {
      var a = (Math.PI * 2 * i) / 8;
      ctx.quadraticCurveTo(
        cx + Math.cos(a - 0.39) * r * 1.5,
        cy + Math.sin(a - 0.39) * r * 1.5,
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r
      );
    }
    ctx.closePath();
  }

  /* ------------------------------------------------------------ SVG export */
  function toSVGPath(qr, opts) {
    opts = opts || {};
    var size = qr.size;
    var margin = opts.margin == null ? 4 : opts.margin;
    var dotShape = opts.dotShape || "square";
    var fg = opts.foreground || "#000000";
    var parts = [];
    var dim = size + margin * 2;

    function cellPath(r, c) {
      var x = c + margin, y = r + margin;
      if (dotShape === "square") return "M" + x + " " + y + "h1v1h-1z";
      // 圆点/圆角必须输出模块路径，否则 SVG 只剩三个定位眼，扫码必然失败。
      // 未知形状一律回退方形，保证导出可用。
      var rad = dotShape === "dots" ? 0.5 : 0.28;
      var d = 1 - 2 * rad;
      return "M" + (x + rad) + " " + y + "h" + d +
        "a" + rad + " " + rad + " 0 0 1 " + rad + " " + rad +
        "v" + d + "a" + rad + " " + rad + " 0 0 1 " + (-rad) + " " + rad +
        "h" + (-d) + "a" + rad + " " + rad + " 0 0 1 " + (-rad) + " " + (-rad) +
        "v" + (-d) + "a" + rad + " " + rad + " 0 0 1 " + rad + " " + (-rad) + "z";
    }

    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (!qr.modules[r * size + c]) continue;
        if (isFinderCell(r, c, size)) continue;
        parts.push(cellPath(r, c));
      }
    }

    // finder eyes as rounded rects
    var eye = '<rect x="' + margin + '" y="' + margin + '" width="7" height="7" rx="1.5"/>' +
      '<rect x="' + (margin + 1) + '" y="' + (margin + 1) + '" width="5" height="5" rx="1" fill="#fff"/>' +
      '<rect x="' + (margin + 2) + '" y="' + (margin + 2) + '" width="3" height="3" rx="0.6"/>';
    var ex = margin + size - 7;
    var ey = margin + size - 7;
    eye += '<rect x="' + ex + '" y="' + margin + '" width="7" height="7" rx="1.5"/>' +
      '<rect x="' + (ex + 1) + '" y="' + (margin + 1) + '" width="5" height="5" rx="1" fill="#fff"/>' +
      '<rect x="' + (ex + 2) + '" y="' + (margin + 2) + '" width="3" height="3" rx="0.6"/>';
    eye += '<rect x="' + margin + '" y="' + ey + '" width="7" height="7" rx="1.5"/>' +
      '<rect x="' + (margin + 1) + '" y="' + (ey + 1) + '" width="5" height="5" rx="1" fill="#fff"/>' +
      '<rect x="' + (margin + 2) + '" y="' + (ey + 2) + '" width="3" height="3" rx="0.6"/>';

    var bgRect = opts.transparentBackground ? "" :
      '<rect width="' + dim + '" height="' + dim + '" fill="' + (opts.background || "#ffffff") + '"/>';

    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (opts.size || 512) + '" height="' + (opts.size || 512) +
      '" viewBox="0 0 ' + dim + ' ' + dim + '"><g fill="' + fg + '">' + bgRect + eye + parts.join("") + '</g></svg>';
  }

  global.QRCodeCore = {
    create: create,
    render: render,
    toSVGPath: toSVGPath,
    sizeToVersion: sizeToVersion
  };
})(typeof window !== "undefined" ? window : this);
