// A QR code for the link that links another device. Always the same size: version 5 with level L, 37 squares wide, up to 106 letters.
// ISO/IEC 18004. No page needed.
const WIDE = 37,
  DATA = 108,
  CHECK = 26;
/* numbers as polynomials: the powers of 2 modulo 285 */
const POWER = [],
  LOG = [];
for (let i = 0, x = 1; i < 255; i++) {
  POWER[i] = x;
  LOG[x] = i;
  x = x < 128 ? x * 2 : (x * 2) ^ 285;
}
const times = (a, b) => (a && b ? POWER[(LOG[a] + LOG[b]) % 255] : 0);
/** The bytes that let a camera read it although some squares are dirty. */
const checks = (data) => {
  let by = [1];
  for (let i = 0; i < CHECK; i++) by = [...by, 0].map((c, j) => c ^ times(by[j - 1] ?? 0, POWER[i]));
  const rest = [...data, ...Array(CHECK).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const k = rest[i];
    by.forEach((c, j) => (rest[i + j] ^= times(c, k)));
  }
  return rest.slice(data.length);
};
const MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];
/* how hard it is to read: long runs, blocks, what looks like a corner, and too much of one colour */
const hard = (m) => {
  let sum = 0;
  const lines = [...m, ...m.map((_, x) => m.map((row) => row[x]))].map((l) => l.join(""));
  for (const l of lines) {
    for (const run of l.match(/0{5,}|1{5,}/g) ?? []) sum += run.length - 2;
    sum += 40 * (l.match(/(?=00001011101|10111010000)/g) ?? []).length;
  }
  for (let y = 1; y < WIDE; y++)
    for (let x = 1; x < WIDE; x++)
      if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) sum += 3;
  const dark = m.flat().reduce((a, b) => a + b, 0) / WIDE ** 2;
  return sum + 10 * Math.floor(Math.abs(dark * 100 - 50) / 5);
};

/** Rows of 0 and 1 (dark). */
export const qr = (text) => {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) throw new Error("too long for this code");
  /* 0100 says that bytes follow, then how many, and in the end 0000 */
  const half = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0],
    data = Array.from({ length: half.length / 2 }, (_, i) => half[2 * i] * 16 + half[2 * i + 1]);
  for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  const bits = [...data, ...checks(data)].flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (b >> i) & 1));

  /* what is the same in every code of this size */
  const fixed = Array.from({ length: WIDE }, () => Array(WIDE).fill(null)),
    ring = (cx, cy, dark, far) => {
      for (let y = cy - far; y <= cy + far; y++)
        for (let x = cx - far; x <= cx + far; x++)
          if (fixed[y] && x >= 0 && x < WIDE)
            fixed[y][x] = dark.includes(Math.max(Math.abs(x - cx), Math.abs(y - cy))) ? 1 : 0;
    };
  for (let i = 0; i < WIDE; i++) fixed[6][i] = fixed[i][6] = i % 2 ? 0 : 1;
  for (const [x, y] of [
    [3, 3],
    [WIDE - 4, 3],
    [3, WIDE - 4],
  ])
    ring(x, y, [0, 1, 3], 4);
  ring(30, 30, [0, 2], 2);
  /* which level and mask, twice */
  const about = (m, mask) => {
    let rest = (8 + mask) << 10;
    for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
    const all = (((8 + mask) << 10) | rest) ^ 0x5412,
      bit = (i) => (all >> i) & 1;
    for (let i = 0; i < 15; i++) {
      m[i < 6 ? i : i < 8 ? i + 1 : WIDE - 15 + i][8] = bit(i);
      m[8][i < 8 ? WIDE - 1 - i : i === 8 ? 7 : 14 - i] = bit(i);
    }
    m[WIDE - 8][8] = 1;
  };
  about(fixed, 0);

  const all = MASKS.map((f, mask) => {
    const m = fixed.map((row) => [...row]);
    let i = 0;
    /* two columns at a time from the right, up and down in turn, around the line in column 6 */
    for (let right = WIDE - 1, up = true; right > 0; right -= 2, up = !up) {
      if (right === 6) right--;
      for (let n = 0; n < WIDE; n++) {
        const y = up ? WIDE - 1 - n : n;
        for (const x of [right, right - 1]) if (fixed[y][x] === null) m[y][x] = (bits[i++] ?? 0) ^ (f(x, y) ? 0 : 1);
      }
    }
    about(m, mask);
    return m;
  });
  return all.reduce((a, b) => (hard(b) < hard(a) ? b : a));
};
