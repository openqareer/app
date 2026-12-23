/**
 * B874: a flat share picture as an 8-bit palette PNG, about three times lighter than
 * the screenshot. The release archive has a size limit, and every picture is in it.
 */
import { crc32, deflateSync } from 'node:zlib';
import { PNG } from 'pngjs';

const COLOURS = 256;
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const spread = (box, channel) => {
  let low = 255;
  let high = 0;
  for (const { rgb } of box) {
    low = Math.min(low, rgb[channel]);
    high = Math.max(high, rgb[channel]);
  }
  return high - low;
};

const widest = (box) => {
  const spreads = [0, 1, 2].map((channel) => spread(box, channel));
  const range = Math.max(...spreads);
  return { range, channel: spreads.indexOf(range) };
};

/** Median cut over the distinct colours, so that rare accents keep their own entries. */
function boxesOf(colours) {
  let boxes = [colours];
  while (boxes.length < COLOURS) {
    const [best] = boxes
      .map((box, index) => ({ index, ...widest(box) }))
      .filter(({ index }) => boxes[index].length > 1)
      .sort((a, b) => b.range - a.range);
    if (!best) break;
    const sorted = [...boxes[best.index]].sort((a, b) => a.rgb[best.channel] - b.rgb[best.channel]);
    const middle = sorted.length >> 1;
    boxes = boxes.toSpliced(best.index, 1, sorted.slice(0, middle), sorted.slice(middle));
  }
  return boxes;
}

/** The most frequent colour of a box, so that large flat areas stay exact. */
const main = (box) => box.reduce((a, b) => (b.count > a.count ? b : a)).rgb;

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

export function toPalettePng(source) {
  const { width, height, data } = PNG.sync.read(source);
  const counts = new Map();
  const pixels = new Uint32Array(width * height);
  for (let i = 0; i < pixels.length; i += 1) {
    pixels[i] = (data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2];
    counts.set(pixels[i], (counts.get(pixels[i]) ?? 0) + 1);
  }
  const colours = [...counts].map(([key, count]) => ({
    key,
    count,
    rgb: [key >> 16, (key >> 8) & 255, key & 255],
  }));
  const boxes = boxesOf(colours);
  const index = new Map(boxes.flatMap((box, i) => box.map(({ key }) => [key, i])));
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      rows[y * (width + 1) + 1 + x] = index.get(pixels[y * width + x]);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(boxes.flatMap(main))),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
