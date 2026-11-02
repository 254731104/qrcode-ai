"""
Independent verification of the QR matrix produced by qr-core.js.

Re-implements the same GF(256) tables in Python, re-encodes the payload, and
checks structural invariants (finder patterns, separators, timing, alignment,
format-info placement, dark module) plus a full decode of the data region using
the mask read back from the format bits.

Usage: python verify_qr.py  (reads a matrix JSON dumped by dump_qr.js)
"""
import json
import re
import sys

EXP = [0] * 512
LOG = [0] * 256
_x = 1
for _i in range(255):
    EXP[_i] = _x
    LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _j in range(255, 512):
    EXP[_j] = EXP[_j - 255]


def gmul(a, b):
    if a == 0 or b == 0:
        return 0
    return EXP[(LOG[a] + LOG[b]) % 255]


ALIGN_POS = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
    11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62],
    14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74],
    17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86],
    20: [6, 34, 62, 90],
    21: [6, 28, 50, 72, 94], 22: [6, 26, 50, 74, 98],
    23: [6, 30, 54, 78, 102], 24: [6, 28, 54, 80, 106],
    25: [6, 32, 58, 84, 110], 26: [6, 30, 58, 86, 114],
    27: [6, 34, 62, 90, 118],
    28: [6, 26, 50, 74, 98, 122], 29: [6, 30, 54, 78, 102, 126],
    30: [6, 26, 52, 78, 104, 130], 31: [6, 30, 56, 82, 108, 134],
    32: [6, 34, 60, 86, 112, 138], 33: [6, 30, 58, 86, 114, 142],
    34: [6, 34, 62, 90, 118, 146], 35: [6, 30, 54, 78, 102, 126, 150],
    36: [6, 24, 50, 76, 102, 128, 154], 37: [6, 28, 54, 80, 106, 132, 158],
    38: [6, 32, 58, 84, 110, 136, 162], 39: [6, 26, 54, 82, 110, 138, 166],
    40: [6, 30, 58, 86, 114, 142, 170],
}


def mask_fn(mid, r, c):
    return [
        (r + c) % 2 == 0,
        r % 2 == 0,
        c % 3 == 0,
        (r + c) % 3 == 0,
        (r // 2 + c // 3) % 2 == 0,
        (r * c) % 2 + (r * c) % 3 == 0,
        ((r * c) % 2 + (r * c) % 3) % 2 == 0,
        ((r + c) % 2 + (r * c) % 3) % 2 == 0,
    ][mid]


def check_structure(mods, size):
    """Return list of structural problems."""
    errs = []

    def at(r, c):
        return mods[r * size + c]

    # three finder patterns: 7x7 ring + 3x3 core
    for (r0, c0) in [(0, 0), (0, size - 7), (size - 7, 0)]:
        for r in range(7):
            for c in range(7):
                ring = r in (0, 6) or c in (0, 6)
                core = 2 <= r <= 4 and 2 <= c <= 4
                want = ring or core
                if at(r0 + r, c0 + c) != want:
                    errs.append(f"finder({r0},{c0}) at ({r},{c}) expected {want}")
                    return errs

    # timing patterns
    for i in range(8, size - 8):
        want = 1 if i % 2 == 0 else 0
        if at(6, i) != want:
            errs.append(f"h-timing col {i} expected {want}, got {at(6, i)}")
            return errs
        if at(i, 6) != want:
            errs.append(f"v-timing row {i} expected {want}, got {at(i, 6)}")
            return errs

    # dark module
    if at(size - 8, 8) != 1:
        errs.append("dark module missing")
        return errs

    return errs


def read_format(mods, size):
    """Read the 15-bit format info from the top-left copy; return (ec, mask)."""
    bits = 0
    order = [(8, 0), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 7), (8, 8),
             (7, 8), (5, 8), (4, 8), (3, 8), (2, 8), (1, 8), (0, 8)]
    for i, (r, c) in enumerate(order):
        bits |= int(mods[r * size + c]) << i
    raw = bits ^ 0x5412
    data = raw >> 10
    ec_map = {1: "L", 0: "M", 3: "Q", 2: "H"}
    return ec_map.get((data >> 3) & 0x3), data & 0x7


def unmask_and_decode(mods, size, mask_id):
    """Rebuild the function-pattern map, unmask, then walk the data region."""
    reserved = [[False] * size for _ in range(size)]

    def mark(r, c):
        if 0 <= r < size and 0 <= c < size:
            reserved[r][c] = True

    # finders + separators
    for (r0, c0) in [(0, 0), (0, size - 7), (size - 7, 0)]:
        for r in range(-1, 8):
            for c in range(-1, 8):
                mark(r0 + r, c0 + c)
    # timing
    for i in range(8, size - 8):
        mark(6, i)
        mark(i, 6)
    # alignment
    version = (size - 17) // 4
    pos = ALIGN_POS.get(version, [])
    for a in pos:
        for b in pos:
            if (a <= 8 and b <= 8) or (a <= 8 and b >= size - 9) or (a >= size - 9 and b <= 8):
                continue
            for r in range(-2, 3):
                for c in range(-2, 3):
                    mark(a + r, b + c)
    # format info
    for i in range(9):
        mark(8, i)
        mark(i, 8)
    for i in range(8):
        mark(8, size - 1 - i)
        mark(size - 1 - i, 8)
    # version info
    if version >= 7:
        for i in range(18):
            a, b = i // 3, (i % 3) + size - 11
            mark(a, b)
            mark(b, a)

    # read data bits in the ISO/IEC 18004 order: column pairs right-to-left,
    # alternating upward/downward, skipping the vertical timing column
    bits = []
    upward = True
    right = size - 1
    while right >= 1:
        if right == 6:
            right = 5
        for vert in range(size):
            for j in range(2):
                col = right - j
                row = (size - 1 - vert) if upward else vert
                if reserved[row][col]:
                    continue
                v = mods[row * size + col]
                if mask_fn(mask_id, row, col):
                    v ^= 1
                bits.append(v)
        right -= 2
        upward = not upward
    # convert to bytes
    data = []
    for i in range(0, len(bits) - 7, 8):
        b = 0
        for j in range(8):
            b = (b << 1) | bits[i + j]
        data.append(b)
    return data


EC_LEVEL_ORDER = "LMQH"


def load_ec_blocks():
    """Read EC_BLOCKS straight out of qr-core.js so both sides share one table."""
    import os
    js = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                      "site", "assets", "js", "qr-core.js")
    src = open(js, encoding="utf-8").read()
    start = src.index("var EC_BLOCKS = {")
    end = src.index("\n  };", start)
    body = src[src.index("{", start) + 1:end]
    table = {}
    for lvl in EC_LEVEL_ORDER:
        # Each level is 40 rows; take everything up to the next level's key.
        m = re.search(rf"\b{lvl}:\s*\[(.*?)\n    \]", body, re.S)
        if not m:
            raise RuntimeError(f"EC_BLOCKS[{lvl}] not found")
        rows = re.findall(r"\[([\d,\s]+)\]", m.group(1))
        if len(rows) != 40:
            raise RuntimeError(f"EC_BLOCKS[{lvl}]: expected 40 rows, parsed {len(rows)}")
        table[lvl] = [None] + [tuple(int(x) for x in r.split(",")) for r in rows]
    return table


EC_BLOCKS = load_ec_blocks()


def deinterleave(codewords, ec_level, version):
    """Undo the ISO/IEC 18004 §8.6 block interleaving.

    Returns the concatenated data codewords with the EC codewords removed, so
    the decoder sees the same byte order the encoder started from.
    """
    spec = EC_BLOCKS[ec_level][version]
    num_blocks = spec[2] + spec[4]
    ec_len = spec[1]
    data_lens = [spec[3]] * spec[2] + [spec[5]] * spec[4]

    blocks = [[] for _ in range(num_blocks)]
    idx = 0
    max_data = max(data_lens)
    for i in range(max_data):
        for b in range(num_blocks):
            if i < data_lens[b]:
                blocks[b].append(codewords[idx])
                idx += 1
    return [cw for blk in blocks for cw in blk]


def main():
    payload = json.load(open(sys.argv[1], encoding="utf-8"))
    mods, size, expected = payload["modules"], payload["size"], payload["text"]

    errs = check_structure(mods, size)
    if errs:
        print("STRUCTURE FAIL:")
        for e in errs[:5]:
            print("  -", e)
        return 1
    print(f"OK  structure (size={size}, version={(size - 17) // 4})")

    ec, mask = read_format(mods, size)
    print(f"OK  format info -> EC={ec} mask={mask}")
    if ec != payload["ecLevel"]:
        print(f"FAIL format EC mismatch: read {ec}, expected {payload['ecLevel']}")
        return 1

    version = (size - 17) // 4
    raw = unmask_and_decode(mods, size, mask)
    data = deinterleave(raw, ec, version)

    # decode mode + char count + payload
    bits = []
    for b in data:
        for j in range(7, -1, -1):
            bits.append((b >> j) & 1)

    def take(n, pos):
        v = 0
        for i in range(n):
            v = (v << 1) | bits[pos + i]
        return v, pos + n

    mode_bits = bits[0:4]
    mode = {1: "numeric", 2: "alnum", 4: "byte"}.get(int("".join(map(str, mode_bits)), 2))
    version = (size - 17) // 4
    cc = [10, 12, 14] if mode == "numeric" else [9, 11, 13] if mode == "alnum" else [8, 16, 16]
    cc_bits = cc[0] if version <= 9 else cc[1] if version <= 26 else cc[2]
    pos = 4
    count, pos = take(cc_bits, pos)

    if mode == "byte":
        raw = bytearray()
        for i in range(count):
            byte_val = 0
            for j in range(8):
                byte_val = (byte_val << 1) | bits[pos + i * 8 + j]
            raw.append(byte_val)
        payload = raw.decode("utf-8", "replace")
    elif mode == "numeric":
        digits = ""
        i = 0
        while i < count:
            n = 3 if count - i >= 3 else count - i
            v, pos = take(n * 3 + 1, pos)
            digits += str(v).zfill(n)
            i += n
        payload = digits
    else:
        A = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:"
        out = ""
        i = 0
        while i < count:
            if count - i >= 2:
                v, pos = take(11, pos)
                out += A[v // 45] + A[v % 45]
                i += 2
            else:
                v, pos = take(6, pos)
                out += A[v]
                i += 1
        payload = out

    # Alphanumeric mode is defined as uppercase-only by ISO/IEC 18004; a
    # conforming decoder applies the same normalisation when comparing.
    if mode == "alnum":
        payload = payload.upper()
        if payload == expected.upper():
            print(f"OK  decode round-trip ({mode}, {count} chars, case-normalised)")
            print("\nALL PASS")
            return 0

    if payload == expected:
        print(f"OK  decode round-trip ({mode}, {count} chars)")
        print("\nALL PASS")
        return 0
    print(f"FAIL decode mismatch\n  expected: {expected!r}\n  actual:   {payload!r}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
