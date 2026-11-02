/* ==========================================================================
   dm-core.js — Data Matrix (ECC-200) encoder.

   A faithful implementation of ISO/IEC 16022:
     - ASCII encodation with digit-pair packing
     - the 129 pad codeword followed by the 253-state randomiser
       ((149 * position) % 253) + 1
     - Reed-Solomon ECC over GF(256) with the 0x12D polynomial, interleaved
       across the symbol's blocks
     - the Annex M symbol character placement (the "utah" shape plus the four
       special corner cases)
     - L-shaped finder patterns and the alternating clock track

   The symbol geometry follows the ISO symbol attribute table: a symbol is
   split into regions, and each region carries its own finder.
   ========================================================================== */
(function (global) {
  "use strict";

  /* ------------------------------------------------------ symbol table */
  /* [dataCapacity, errorCodewords, regionRows, regionCols, dataRegions,
     rsBlockData, rsBlockError]
     `dataRegions` is the total number of regions (1, 2, 4, 16 or 36) and
     determines the horizontal/vertical split. */
  var SYMBOLS = [
    { size: 10, data: 3, ecc: 5, rw: 8, rh: 8, regions: 1 },
    { size: 12, data: 5, ecc: 7, rw: 10, rh: 10, regions: 1 },
    { size: 14, data: 8, ecc: 10, rw: 12, rh: 12, regions: 1 },
    { size: 16, data: 12, ecc: 12, rw: 14, rh: 14, regions: 1 },
    { size: 18, data: 18, ecc: 14, rw: 16, rh: 16, regions: 1 },
    { size: 20, data: 22, ecc: 18, rw: 18, rh: 18, regions: 1 },
    { size: 22, data: 30, ecc: 20, rw: 20, rh: 20, regions: 1 },
    { size: 24, data: 36, ecc: 24, rw: 22, rh: 22, regions: 1 },
    { size: 26, data: 44, ecc: 28, rw: 24, rh: 24, regions: 1 },
    { size: 32, data: 62, ecc: 36, rw: 14, rh: 14, regions: 4 },
    { size: 36, data: 86, ecc: 42, rw: 16, rh: 16, regions: 4 },
    { size: 40, data: 114, ecc: 48, rw: 18, rh: 18, regions: 4 },
    { size: 44, data: 144, ecc: 56, rw: 20, rh: 20, regions: 4 },
    { size: 48, data: 174, ecc: 68, rw: 22, rh: 22, regions: 4 },
    { size: 52, data: 204, ecc: 84, rw: 24, rh: 24, regions: 4, rsData: 102, rsEcc: 42 },
    { size: 64, data: 280, ecc: 112, rw: 14, rh: 14, regions: 16, rsData: 140, rsEcc: 56 },
    { size: 72, data: 368, ecc: 144, rw: 16, rh: 16, regions: 16, rsData: 92, rsEcc: 36 },
    { size: 80, data: 456, ecc: 192, rw: 18, rh: 18, regions: 16, rsData: 114, rsEcc: 48 },
    { size: 88, data: 576, ecc: 224, rw: 20, rh: 20, regions: 16, rsData: 144, rsEcc: 56 },
    { size: 96, data: 696, ecc: 272, rw: 22, rh: 22, regions: 16, rsData: 174, rsEcc: 68 },
    { size: 104, data: 816, ecc: 336, rw: 24, rh: 24, regions: 16, rsData: 136, rsEcc: 56 },
    { size: 120, data: 1050, ecc: 408, rw: 18, rh: 18, regions: 36, rsData: 175, rsEcc: 68 },
    { size: 132, data: 1304, ecc: 496, rw: 20, rh: 20, regions: 36, rsData: 163, rsEcc: 62 },
    { size: 144, data: 1558, ecc: 620, rw: 22, rh: 22, regions: 36, rsData: 156, rsEcc: 62 }
  ];

  /** Horizontal / vertical region counts for each total region count. */
  function regionSplit(regions) {
    switch (regions) {
      case 1: return [1, 1];
      case 2: return [2, 1];
      case 4: return [2, 2];
      case 16: return [4, 4];
      case 36: return [6, 6];
      default: throw new Error("unsupported region count " + regions);
    }
  }

  function symbolWidth(sym) {
    var split = regionSplit(sym.regions);
    return split[0] * sym.rw + split[0] * 2;
  }

  function symbolHeight(sym) {
    var split = regionSplit(sym.regions);
    return split[1] * sym.rh + split[1] * 2;
  }

  /* --------------------------------------------------------- GF(256) RS */
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x12D; // ECC-200 field polynomial
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function mul(a, b) {
    if (!a || !b) return 0;
    return EXP[(LOG[a] + LOG[b]) % 255];
  }

  function generator(degree) {
    var g = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= mul(g[j], EXP[i]);
      }
      g = next;
    }
    return g;
  }

  /** Reed-Solomon remainder: the `count` error-correction codewords. */
  function rsEncode(data, count) {
    var gen = generator(count);
    var res = new Array(count).fill(0);
    for (var k = 0; k < data.length; k++) {
      var f = data[k] ^ res[0];
      res.shift();
      res.push(0);
      if (f) for (var m = 0; m < count; m++) res[m] ^= mul(gen[m + 1], f);
    }
    return res;
  }

  /* ------------------------------------------------------- encodation */
  /**
   * ASCII encodation (ISO/IEC 16022 clause 5.2.3):
   *   two digits  -> one codeword (130..229)
   *   ASCII < 128 -> one codeword (value + 1)
   *   extended    -> 235 (upper shift) followed by the value
   */
  function encodeAscii(text) {
    var out = [];
    var i = 0;
    while (i < text.length) {
      var a = text.charCodeAt(i);
      var b = i + 1 < text.length ? text.charCodeAt(i + 1) : -1;
      if (a >= 48 && a <= 57 && b >= 48 && b <= 57) {
        out.push((a - 48) * 10 + (b - 48) + 130);
        i += 2;
      } else if (a < 128) {
        out.push(a + 1);
        i += 1;
      } else {
        out.push(235);
        out.push(a - 128 + 1);
        i += 1;
      }
    }
    return out;
  }

  /** 253-state randomiser: ((149 * position) % 253) + 1, offset by the pad. */
  function randomize253State(position) {
    var pseudoRandom = ((149 * position) % 253) + 1;
    var temp = 129 + pseudoRandom;
    return temp <= 254 ? temp : temp - 254;
  }

  /**
   * Split into blocks, compute each block's ECC and interleave them.
   *
   * The data codewords are dealt out round-robin (block b takes codewords
   * b, b+blockCount, b+2*blockCount, ...) and the ECC codewords are
   * interleaved the same way.
   */
  function buildCodewordStream(cw, sym) {
    var blockCount = 1;
    var blockDataLen = sym.data;
    var blockEccLen = sym.ecc;
    if (sym.rsData) {
      blockDataLen = sym.rsData;
      blockEccLen = sym.rsEcc;
      blockCount = Math.floor(sym.data / sym.rsData);
    }
    if (blockCount === 1) {
      return cw.concat(rsEncode(cw, blockEccLen));
    }

    var out = cw.slice();
    var eccSlots = new Array(blockEccLen * blockCount).fill(0);

    for (var b = 0; b < blockCount; b++) {
      var block = [];
      for (var d = b; d < sym.data; d += blockCount) block.push(cw[d]);
      var ecc = rsEncode(block, blockEccLen);
      var pos = 0;
      for (var e = b; e < blockEccLen * blockCount; e += blockCount) {
        eccSlots[e] = ecc[pos++];
      }
    }
    return out.concat(eccSlots);
  }

  /* ------------------------------------------- symbol character placement */
  /**
   * Annex M placement: sweep diagonally, placing each codeword's eight bits
   * in the "utah" shape, with the four special corners handled first.
   */
  function placeCodewords(codewords, numrows, numcols) {
    var bits = new Int8Array(numcols * numrows).fill(-1);

    function noBit(col, row) { return bits[row * numcols + col] < 0; }
    function setBit(col, row, v) { bits[row * numcols + col] = v ? 1 : 0; }

    function module(row, col, pos, bit) {
      // the placement walks off the edges of the symbol; the standard wraps
      // the coordinate back into range with a fixed offset
      if (row < 0) {
        row += numrows;
        col += 4 - ((numrows + 4) % 8);
      }
      if (col < 0) {
        col += numcols;
        row += 4 - ((numcols + 4) % 8);
      }
      if (row < 0 || row >= numrows || col < 0 || col >= numcols) return;
      var v = codewords[pos] & (1 << (8 - bit));
      setBit(col, row, v !== 0);
    }

    function utah(row, col, pos) {
      module(row - 2, col - 2, pos, 1);
      module(row - 2, col - 1, pos, 2);
      module(row - 1, col - 2, pos, 3);
      module(row - 1, col - 1, pos, 4);
      module(row - 1, col, pos, 5);
      module(row, col - 2, pos, 6);
      module(row, col - 1, pos, 7);
      module(row, col, pos, 8);
    }

    function corner1(pos) {
      module(numrows - 1, 0, pos, 1);
      module(numrows - 1, 1, pos, 2);
      module(numrows - 1, 2, pos, 3);
      module(0, numcols - 2, pos, 4);
      module(0, numcols - 1, pos, 5);
      module(1, numcols - 1, pos, 6);
      module(2, numcols - 1, pos, 7);
      module(3, numcols - 1, pos, 8);
    }
    function corner2(pos) {
      module(numrows - 3, 0, pos, 1);
      module(numrows - 2, 0, pos, 2);
      module(numrows - 1, 0, pos, 3);
      module(0, numcols - 4, pos, 4);
      module(0, numcols - 3, pos, 5);
      module(0, numcols - 2, pos, 6);
      module(0, numcols - 1, pos, 7);
      module(1, numcols - 1, pos, 8);
    }
    function corner3(pos) {
      module(numrows - 3, 0, pos, 1);
      module(numrows - 2, 0, pos, 2);
      module(numrows - 1, 0, pos, 3);
      module(0, numcols - 2, pos, 4);
      module(0, numcols - 1, pos, 5);
      module(1, numcols - 1, pos, 6);
      module(2, numcols - 1, pos, 7);
      module(3, numcols - 1, pos, 8);
    }
    function corner4(pos) {
      module(numrows - 1, 0, pos, 1);
      module(numrows - 1, numcols - 1, pos, 2);
      module(0, numcols - 3, pos, 3);
      module(0, numcols - 2, pos, 4);
      module(0, numcols - 1, pos, 5);
      module(1, numcols - 3, pos, 6);
      module(1, numcols - 2, pos, 7);
      module(1, numcols - 1, pos, 8);
    }

    var pos = 0;
    var row = 4;
    var col = 0;

    do {
      if (row === numrows && col === 0) corner1(pos++);
      if (row === numrows - 2 && col === 0 && (numcols % 4) !== 0) corner2(pos++);
      if (row === numrows - 2 && col === 0 && numcols % 8 === 4) corner3(pos++);
      if (row === numrows + 4 && col === 2 && (numcols % 8) === 0) corner4(pos++);

      do {
        if (row < numrows && col >= 0 && noBit(col, row)) utah(row, col, pos++);
        row -= 2;
        col += 2;
      } while (row >= 0 && col < numcols);
      row++;
      col += 3;

      do {
        if (row >= 0 && col < numcols && noBit(col, row)) utah(row, col, pos++);
        row += 2;
        col -= 2;
      } while (row < numrows && col >= 0);
      row += 3;
      col++;
    } while (row < numrows || col < numcols);

    // the lower right-hand corner gets a fixed pattern when untouched
    if (noBit(numcols - 1, numrows - 1)) {
      setBit(numcols - 1, numrows - 1, true);
      setBit(numcols - 2, numrows - 2, true);
    }
    return bits;
  }

  /* ------------------------------------------------- finder / clock track */
  /**
   * Build the full symbol from the placed data matrix.
   *
   * The symbol is a grid of regions. Between the regions there is a solid
   * dark column on the left of every region and an alternating column on its
   * right; likewise a solid dark row under every region and an alternating
   * row above it. The top edge of the symbol alternates, and the bottom
   * edge is solid.
   */
  function assembleSymbol(data, sym) {
    var split = regionSplit(sym.regions);
    var hRegions = split[0], vRegions = split[1];
    var dataWidth = hRegions * sym.rw;
    var dataHeight = vRegions * sym.rh;
    var numcols = dataWidth + hRegions * 2;
    var numrows = dataHeight + vRegions * 2;

    var grid = [];
    for (var r = 0; r < numrows; r++) grid.push(new Array(numcols).fill(0));

    var matrixY = 0;
    for (var y = 0; y < dataHeight; y++) {
      var matrixX = 0;
      // the top edge of a region row alternates 0/1
      if (y % sym.rh === 0) {
        for (var t = 0; t < numcols; t++) {
          grid[matrixY][matrixX] = (t % 2) === 0 ? 1 : 0;
          matrixX++;
        }
        matrixY++;
        matrixX = 0;
      }
      for (var x = 0; x < dataWidth; x++) {
        // the left edge of a region column is solid dark
        if (x % sym.rw === 0) {
          grid[matrixY][matrixX] = 1;
          matrixX++;
        }
        grid[matrixY][matrixX] = data[y][x];
        matrixX++;
        // the right edge of a region column alternates
        if (x % sym.rw === sym.rw - 1) {
          grid[matrixY][matrixX] = (y % 2) === 0 ? 1 : 0;
          matrixX++;
        }
      }
      matrixY++;
      // the bottom edge of a region row is solid dark
      if (y % sym.rh === sym.rh - 1) {
        for (var b = 0; b < numcols; b++) {
          grid[matrixY][b] = 1;
        }
        matrixY++;
      }
    }
    return { grid: grid, numrows: numrows, numcols: numcols };
  }

  /* ---------------------------------------------------------- encode() */
  function encode(text) {
    var s = String(text);
    if (!s.length) {
      return { bits: [], invalid: true, reason: "Data Matrix: enter some text to encode" };
    }

    var encoded = encodeAscii(s);
    var sym = null;
    for (var i = 0; i < SYMBOLS.length; i++) {
      if (encoded.length <= SYMBOLS[i].data) { sym = SYMBOLS[i]; break; }
    }
    if (!sym) {
      return {
        bits: [],
        invalid: true,
        reason: "Data Matrix: payload exceeds the supported range (max " +
                SYMBOLS[SYMBOLS.length - 1].data + " codewords)"
      };
    }

    // pad: 129 then the 253-state randomiser
    var cw = encoded.slice();
    if (cw.length < sym.data) cw.push(129);
    while (cw.length < sym.data) cw.push(randomize253State(cw.length + 1));

    var stream = buildCodewordStream(cw, sym);

    // the placement runs on the data area only
    var split = regionSplit(sym.regions);
    var dataWidth = split[0] * sym.rw;
    var dataHeight = split[1] * sym.rh;

    var placed = placeCodewords(stream, dataHeight, dataWidth);
    var data = [];
    for (var r = 0; r < dataHeight; r++) {
      var line = [];
      for (var c = 0; c < dataWidth; c++) {
        var v = placed[r * dataWidth + c];
        line.push(v < 0 ? 0 : v);
      }
      data.push(line);
    }

    var built = assembleSymbol(data, sym);
    var grid = built.grid;

    var bits = [];
    for (var r2 = 0; r2 < built.numrows; r2++) {
      for (var c2 = 0; c2 < built.numcols; c2++) bits.push(grid[r2][c2]);
    }
    return {
      bits: bits,
      size: built.numrows,
      matrix: grid,
      text: s,
      plain: s
    };
  }

  global.DMCode = {
    encode: encode,
    encodeAscii: encodeAscii,
    randomize253State: randomize253State,
    rsEncode: rsEncode,
    SYMBOLS: SYMBOLS,
    regionSplit: regionSplit
  };
})(typeof window !== "undefined" ? window : globalThis);
