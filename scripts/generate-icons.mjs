/**
 * One-shot script: rasterises the Afterburner brand SVG into PWA icons.
 *
 * Run:  node scripts/generate-icons.mjs
 * Deps: sharp (already in node_modules via Next.js)
 *
 * Outputs (all committed to public/):
 *   icon-192.png       — 192×192, purpose "any"
 *   icon-512.png       — 512×512, purpose "any"
 *   icon-maskable.png  — 512×512, purpose "maskable" (mark in centre 60%)
 *   apple-touch-icon.png — 180×180
 *   favicon.ico        — 48/32/16 multi-size ICO
 */

import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "..", "public");

const BG = "#05070A";

/**
 * Build the brand SVG at a given viewBox size with the mark centred.
 * markPct controls how much of the canvas the mark fills (0–1).
 */
function brandSvg(size, markPct = 0.8) {
  // The mark's native viewBox is 0 0 32 32.
  const markSize = Math.round(size * markPct);
  const offset = Math.round((size - markSize) / 2);

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${BG}"/>
  <svg x="${offset}" y="${offset}" width="${markSize}" height="${markSize}" viewBox="0 0 32 32">
    <defs><linearGradient id="fl" x1="0" x2="1">
      <stop offset="0" stop-color="#FF7A1A" stop-opacity=".2"/>
      <stop offset="1" stop-color="#FF2E4D"/>
    </linearGradient></defs>
    <path d="M3 9 L12 12 L12 20 L3 23 Z" fill="none" stroke="#5E6B78" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M13 12 C20 12 24 14 30 16 C24 18 20 20 13 20 Z" fill="url(#fl)"/>
    <path d="M13 14.5 C18 14.5 21 15.2 25 16 C21 16.8 18 17.5 13 17.5 Z" fill="#FFE3E8" opacity=".85"/>
  </svg>
</svg>`);
}

/**
 * Build a multi-size ICO file from an array of PNG buffers.
 * ICO format: https://en.wikipedia.org/wiki/ICO_(file_format)
 */
function buildIco(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = dirEntrySize * count;
  let dataOffset = headerSize + dirSize;

  // ICO header
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);     // reserved
  header.writeUInt16LE(1, 2);     // type: ICO
  header.writeUInt16LE(count, 4); // image count

  const dirEntries = [];
  const sizes = [48, 32, 16]; // must match pngBuffers order

  for (let i = 0; i < count; i++) {
    const entry = Buffer.alloc(dirEntrySize);
    const s = sizes[i];
    entry.writeUInt8(s < 256 ? s : 0, 0);  // width
    entry.writeUInt8(s < 256 ? s : 0, 1);  // height
    entry.writeUInt8(0, 2);                 // colour palette
    entry.writeUInt8(0, 3);                 // reserved
    entry.writeUInt16LE(1, 4);              // colour planes
    entry.writeUInt16LE(32, 6);             // bits per pixel
    entry.writeUInt32LE(pngBuffers[i].length, 8);  // size of image data
    entry.writeUInt32LE(dataOffset, 12);           // offset to image data
    dirEntries.push(entry);
    dataOffset += pngBuffers[i].length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers]);
}

async function main() {
  // "any" icons — mark fills ~80% of canvas
  const icon192 = await sharp(brandSvg(192, 0.8))
    .png()
    .toBuffer();
  writeFileSync(resolve(OUT, "icon-192.png"), icon192);
  console.log("✓ icon-192.png");

  const icon512 = await sharp(brandSvg(512, 0.8))
    .png()
    .toBuffer();
  writeFileSync(resolve(OUT, "icon-512.png"), icon512);
  console.log("✓ icon-512.png");

  // Maskable — mark in centre 60% so the safe zone is never cropped
  const iconMaskable = await sharp(brandSvg(512, 0.6))
    .png()
    .toBuffer();
  writeFileSync(resolve(OUT, "icon-maskable.png"), iconMaskable);
  console.log("✓ icon-maskable.png");

  // Apple touch icon — 180×180, same 80% fill
  const appleIcon = await sharp(brandSvg(180, 0.8))
    .png()
    .toBuffer();
  writeFileSync(resolve(OUT, "apple-touch-icon.png"), appleIcon);
  console.log("✓ apple-touch-icon.png");

  // Favicon.ico — 48, 32, 16
  const ico48 = await sharp(brandSvg(48, 0.8)).png().toBuffer();
  const ico32 = await sharp(brandSvg(32, 0.8)).png().toBuffer();
  const ico16 = await sharp(brandSvg(16, 0.8)).png().toBuffer();
  const ico = buildIco([ico48, ico32, ico16]);
  writeFileSync(resolve(OUT, "favicon.ico"), ico);
  console.log("✓ favicon.ico (48/32/16)");

  console.log("\nDone — all icons written to public/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
