#!/usr/bin/env python3
"""Independent Data Matrix (ECC-200) verifier.

The extraction walk is transcribed from the ZXing reference implementation
(DefaultPlacement) so that the JavaScript encoder is checked against a
second, independent implementation of ISO/IEC 16022 rather than against
itself.

Usage:  python verify_dm.py <dump.json>
"""
import json
import sys

# --- symbol attribute table (ISO/IEC 16022 table 7) ---------------------
# (dataCapacity, errorCodewords, regionRows, regionCols, dataRegions,
#  rsBlockData, rsBlockError)
SYMS = [
    (3, 5, 8, 8, 1, None, None),
    (5, 7, 10, 10, 1, None, None),
    (8, 10, 12, 12, 1, None, None),
    (12, 12, 14, 14, 1, None, None),
    (18, 14, 16, 16, 1, None, None),
    (22, 18, 18, 18, 1, None, None),
    (30, 20, 20, 20, 1, None, None),
    (36, 24, 22, 22, 1, None, None),
    (44, 28, 24, 24, 1, None, None),
    (62, 36, 14, 14, 4, None, None),
    (86, 42, 16, 16, 4, None, None),
    (114, 48, 18, 18, 4, None, None),
    (144, 56, 20, 20, 4, None, None),
    (174, 68, 22, 22, 4, None, None),
    (204, 84, 24, 24, 4, 102, 42),
    (280, 112, 14, 14, 16, 140, 56),
    (368, 144, 16, 16, 16, 92, 36),
    (456, 192, 18, 18, 16, 114, 48),
    (576, 224, 20, 20, 16, 144, 56),
    (696, 272, 22, 22, 16, 174, 68),
    (816, 336, 24, 24, 16, 136, 56),
    (1050, 408, 18, 18, 36, 175, 68),
    (1304, 496, 20, 20, 36, 163, 62),
    (1558, 620, 22, 22, 36, 156, 62),
]


def region_split(regions):
    return {1: (1, 1), 2: (2, 1), 4: (2, 2), 16: (4, 4), 36: (6, 6)}[regions]


def symbol_dims(sym):
    dc, ec, rw, rh, regions, rsd, rse = sym
    h, v = region_split(regions)
    return h * rw + h * 2, v * rh + v * 2


def lookup(n):
    for s in SYMS:
        if n <= s[0]:
            return s
    return None


# --- GF(256) with the ECC-200 polynomial ---------------------------------
EXP = [0] * 512
LOG = [0] * 256
_x = 1
for _i in range(255):
    EXP[_i] = _x
    LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x12D
for _j in range(255, 512):
    EXP[_j] = EXP[_j - 255]


def gmul(a, b):
    return 0 if a == 0 or b == 0 else EXP[(LOG[a] + LOG[b]) % 255]


def rs_encode(data, nsym):
    gen = [1]
    for i in range(nsym):
        nxt = [0] * (len(gen) + 1)
        for j in range(len(gen)):
            nxt[j] ^= gen[j]
            nxt[j + 1] ^= gmul(gen[j], EXP[i])
        gen = nxt
    res = [0] * nsym
    for k in data:
        f = k ^ res[0]
        res.pop(0)
        res.append(0)
        if f:
            for m in range(nsym):
                res[m] ^= gmul(gen[m + 1], f)
    return res


# --- the Annex M walk (ZXing DefaultPlacement) ----------------------------
def extract_codewords(matrix, numrows, numcols):
    filled = [-1] * (numcols * numrows)
    coords = []

    def nobit(c, r):
        return filled[r * numcols + c] < 0

    def setbit(c, r, v):
        filled[r * numcols + c] = 1 if v else 0

    def module(r, c, p, b):
        if r < 0:
            r += numrows
            c += 4 - ((numrows + 4) % 8)
        if c < 0:
            c += numcols
            r += 4 - ((numcols + 4) % 8)
        if 0 <= r < numrows and 0 <= c < numcols:
            coords.append((r * numcols + c, p, b))

    def utah(r, c, p):
        module(r - 2, c - 2, p, 1); module(r - 2, c - 1, p, 2)
        module(r - 1, c - 2, p, 3); module(r - 1, c - 1, p, 4)
        module(r - 1, c, p, 5); module(r, c - 2, p, 6)
        module(r, c - 1, p, 7); module(r, c, p, 8)

    def corner1(p):
        module(numrows - 1, 0, p, 1); module(numrows - 1, 1, p, 2)
        module(numrows - 1, 2, p, 3); module(0, numcols - 2, p, 4)
        module(0, numcols - 1, p, 5); module(1, numcols - 1, p, 6)
        module(2, numcols - 1, p, 7); module(3, numcols - 1, p, 8)

    def corner2(p):
        module(numrows - 3, 0, p, 1); module(numrows - 2, 0, p, 2)
        module(numrows - 1, 0, p, 3); module(0, numcols - 4, p, 4)
        module(0, numcols - 3, p, 5); module(0, numcols - 2, p, 6)
        module(0, numcols - 1, p, 7); module(1, numcols - 1, p, 8)

    def corner3(p):
        module(numrows - 3, 0, p, 1); module(numrows - 2, 0, p, 2)
        module(numrows - 1, 0, p, 3); module(0, numcols - 2, p, 4)
        module(0, numcols - 1, p, 5); module(1, numcols - 1, p, 6)
        module(2, numcols - 1, p, 7); module(3, numcols - 1, p, 8)

    def corner4(p):
        module(numrows - 1, 0, p, 1); module(numrows - 1, numcols - 1, p, 2)
        module(0, numcols - 3, p, 3); module(0, numcols - 2, p, 4)
        module(0, numcols - 1, p, 5); module(1, numcols - 3, p, 6)
        module(1, numcols - 2, p, 7); module(1, numcols - 1, p, 8)

    pos = 0
    row, col = 4, 0
    while True:
        if row == numrows and col == 0:
            corner1(pos); pos += 1
        if row == numrows - 2 and col == 0 and (numcols % 4) != 0:
            corner2(pos); pos += 1
        if row == numrows - 2 and col == 0 and numcols % 8 == 4:
            corner3(pos); pos += 1
        if row == numrows + 4 and col == 2 and (numcols % 8) == 0:
            corner4(pos); pos += 1

        while True:
            if row < numrows and col >= 0 and nobit(col, row):
                utah(row, col, pos); pos += 1
            row -= 2
            col += 2
            if not (row >= 0 and col < numcols):
                break
        row += 1
        col += 3

        while True:
            if row >= 0 and col < numcols and nobit(col, row):
                utah(row, col, pos); pos += 1
            row += 2
            col -= 2
            if not (row < numrows and col >= 0):
                break
        row += 3
        col += 1

        if not (row < numrows or col < numcols):
            break

    if nobit(numcols - 1, numrows - 1):
        setbit(numcols - 1, numrows - 1, True)
        setbit(numcols - 2, numrows - 2, True)

    out = [0] * pos
    for idx, p, b in coords:
        if matrix[idx // numcols][idx % numcols]:
            out[p] |= (1 << (8 - b))
    return out


def decode_ascii(cw):
    out = []
    i = 0
    while i < len(cw):
        v = cw[i]
        if v == 129:
            break
        if 1 <= v <= 128:
            out.append(chr(v - 1))
            i += 1
        elif 130 <= v <= 229:
            out.append(f"{v - 130:02d}")
            i += 1
        elif v == 235:
            i += 1
            if i < len(cw):
                out.append(chr(cw[i] - 1 + 128))
                i += 1
        else:
            i += 1
    return "".join(out)


def verify(case):
    size = case["size"]
    matrix = case["matrix"]
    text = case["text"]
    sym = lookup(case["encoded"])
    if sym is None:
        return False, "no matching symbol"
    numrows, numcols = symbol_dims(sym)
    if numrows != size:
        return False, f"size mismatch: expected {numrows}, got {size}"

    dc, ec, rw, rh, regions, rsd, rse = sym
    # Recover the data-area matrix from the full symbol using the same
    # row-wise mapping the assembler used.
    h, v = region_split(regions)
    data_width = h * rw
    data_height = v * rh
    data = []
    matrix_y = 0
    for y in range(data_height):
        matrix_x = 0
        if y % rh == 0:
            matrix_y += 1
            matrix_x = 0
        row = []
        for x in range(data_width):
            if x % rw == 0:
                matrix_x += 1
            row.append(matrix[matrix_y][matrix_x])
            matrix_x += 1
            if x % rw == rw - 1:
                matrix_x += 1
        data.append(row)
        matrix_y += 1
        if y % rh == rh - 1:
            matrix_y += 1
    cw = extract_codewords(data, data_height, data_width)
    if rsd:
        block_data, block_ecc, block_count = rsd, rse, dc // rsd
    else:
        block_data, block_ecc, block_count = dc, ec, 1

    # The data codewords keep their original order in the symbol; only the
    # error-correction codewords are interleaved across the blocks.
    # To check the ECC we rebuild each block from the interleaved data
    # (block b holds codewords b, b+blockCount, ...) and compare its
    # recomputed ECC with the interleaved ECC stream.
    blocks = [[] for _ in range(block_count)]
    for b in range(block_count):
        for d in range(b, dc, block_count):
            blocks[b].append(cw[d])
    eccs = [[] for _ in range(block_count)]
    ecc_stream = cw[dc:dc + block_ecc * block_count]
    for b in range(block_count):
        for e in range(b, block_ecc * block_count, block_count):
            eccs[b].append(ecc_stream[e])

    for b in range(block_count):
        if rs_encode(blocks[b], block_ecc) != eccs[b]:
            return False, f"block {b} Reed-Solomon mismatch"

    flat = cw[:dc]
    expected = case.get("raw", text)
    decoded = decode_ascii(flat)
    if decoded != expected:
        # report the first divergence
        for i, (a, b) in enumerate(zip(decoded, expected)):
            if a != b:
                return False, f"text differs at index {i}: got {a!r} want {b!r}"
        return False, f"length differs: got {len(decoded)} want {len(expected)}"
    return (True,
            f"{size}x{size}, {len(flat)} data cw, {block_count} block(s), "
            f"RS verified, text recovered")


def main():
    payload = json.load(open(sys.argv[1], encoding="utf-8"))
    passed = failed = 0
    for c in payload["cases"]:
        ok, msg = verify(c)
        if ok:
            passed += 1
            print(f"  ok   {c['text']!r:28s} {msg}")
        else:
            failed += 1
            print(f"  FAIL {c['text']!r:28s} {msg}")
    print(f"\n{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
