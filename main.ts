// Brewed to Perfection: A Sleepy Owl Barista's First Latte Art
// make.fun entry u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db
//
// Copies the bundled 1024x1024 PNG to /output/entry.png after validating
// the gate requirements: whole PNG, 1024x1024, at most 1 MiB.
// Node standard library only; deterministic, no network, no randomness.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576; // 1 MiB gate limit
const EXPECTED = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "assets", "entry.png");

function fail(message: string): never {
  throw new Error(`entry.png validation failed: ${message}`);
}

const bytes = readFileSync(source);
const size = statSync(source).size;

if (size === 0 || size > MAX_BYTES) {
  fail(`size ${size} is outside 1..${MAX_BYTES} bytes`);
}

// PNG signature: 89 50 4E 47 0D 0A 1A 0A
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
for (let i = 0; i < signature.length; i++) {
  if (bytes[i] !== signature[i]) fail("missing PNG signature");
}

// IHDR is the first chunk: length (4) + "IHDR" (4) + width (4) + height (4)
if (bytes.toString("ascii", 12, 16) !== "IHDR") fail("missing IHDR chunk");
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== EXPECTED || height !== EXPECTED) {
  fail(`dimensions ${width}x${height}, expected ${EXPECTED}x${EXPECTED}`);
}

// A whole PNG ends with the 12-byte IEND chunk:
// 00 00 00 00 49 45 4E 44 AE 42 60 82
const iend = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
if (bytes.length < iend.length) fail("file too short for IEND chunk");
for (let i = 0; i < iend.length; i++) {
  if (bytes[bytes.length - iend.length + i] !== iend[i]) {
    fail("missing IEND trailer (truncated PNG)");
  }
}

let outDir = "/output";
try {
  mkdirSync(outDir, { recursive: true });
} catch {
  outDir = join(here, "output");
  mkdirSync(outDir, { recursive: true });
}

const destination = join(outDir, "entry.png");
copyFileSync(source, destination);

const written = statSync(destination).size;
if (written !== size) fail(`wrote ${written} bytes, expected ${size}`);

console.log(
  `wrote ${destination}: ${width}x${height} PNG, ${written} bytes (gate limit ${MAX_BYTES})`,
);
