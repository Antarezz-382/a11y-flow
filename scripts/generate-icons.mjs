import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = clamp(x, x0 + r, x1 - r);
  const cy = clamp(y, y0 + r, y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function inGlyph(x, y) {
  if (Math.hypot(x - 0.5, y - 0.235) <= 0.09) return true;
  if (distToSegment(x, y, 0.225, 0.4, 0.775, 0.4) <= 0.055) return true;
  if (distToSegment(x, y, 0.5, 0.4, 0.5, 0.59) <= 0.062) return true;
  if (distToSegment(x, y, 0.5, 0.575, 0.3, 0.845) <= 0.055) return true;
  if (distToSegment(x, y, 0.5, 0.575, 0.7, 0.845) <= 0.055) return true;
  return false;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 4;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let bgHits = 0;
      let glyphHits = 0;
      let gradSum = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          if (inRoundedRect(x, y, 0.02, 0.02, 0.98, 0.98, 0.22)) {
            bgHits++;
            gradSum += (x + y) / 2;
            if (inGlyph(x, y)) glyphHits++;
          }
        }
      }
      const total = SS * SS;
      const i = (py * size + px) * 4;
      if (bgHits === 0) continue;
      const t = gradSum / bgHits;
      const bgR = 99 + (139 - 99) * t;
      const bgG = 102 + (92 - 102) * t;
      const bgB = 241 + (246 - 241) * t;
      const whiteShare = glyphHits / bgHits;
      rgba[i] = Math.round(bgR + (255 - bgR) * whiteShare);
      rgba[i + 1] = Math.round(bgG + (255 - bgG) * whiteShare);
      rgba[i + 2] = Math.round(bgB + (255 - bgB) * whiteShare);
      rgba[i + 3] = Math.round((bgHits / total) * 255);
    }
  }
  return encodePng(size, size, rgba);
}

mkdirSync('packages/extension/icons', { recursive: true });
mkdirSync('docs', { recursive: true });
for (const size of [16, 48, 128]) {
  writeFileSync(`packages/extension/icons/icon${size}.png`, renderIcon(size));
  console.log(`icon${size}.png written`);
}
copyFileSync('packages/extension/icons/icon128.png', 'docs/icon1.png');
console.log('docs/icon1.png written');
