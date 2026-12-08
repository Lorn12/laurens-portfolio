import { removeBackground } from "@imgly/background-removal-node";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const inputPath = path.join(root, "public/images/hero-industrial.webp");
const tmpPng = path.join(root, "public/images/_hero-src.png");
const outWebp = path.join(root, "public/images/hero-industrial-fg.webp");

console.log("Converting source to PNG…");
await sharp(inputPath).png().toFile(tmpPng);

const input = await readFile(tmpPng);
console.log("Removing background…");
const blob = await removeBackground(new Blob([input], { type: "image/png" }), {
  model: "medium",
  output: { format: "image/png", quality: 1 },
});
let buffer = Buffer.from(await blob.arrayBuffer());

buffer = await sharp(buffer)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
  .then(async ({ data, info }) => {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 18) data[i + 3] = 0;
      else if (data[i + 3] > 180) data[i + 3] = 255;
    }
    return sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .webp({ quality: 92, alphaQuality: 100 })
      .toBuffer();
  });

await sharp(buffer).toFile(outWebp);
console.log("Wrote", outWebp);
await unlink(tmpPng).catch(() => {});
await unlink(path.join(root, "public/images/_hero-fg-preview.png")).catch(() => {});
