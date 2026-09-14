// Resize and encode original generated artwork; retain the source master untouched.
import sharp from "sharp";
import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const [kind, source] = process.argv.slice(2);
const widths = { hero: 720, approvals: 580, security: 580, messages: 580, empty: 320 };
if (!Object.hasOwn(widths, kind) || !source) throw new Error("Usage: node scripts/optimize-admin-art.mjs <hero|approvals|security|messages|empty> <source-image-path>");
const target = fileURLToPath(new URL(`../public/admin-art/admin-${kind}.webp`, import.meta.url));
const metadata = await sharp(source).metadata();
if (!metadata.hasAlpha) throw new Error("Expected artwork with a real transparent background. Review the source before using it.");
const size = widths[kind];
await sharp(source).resize(size, Math.round(size * 1.25), { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 82, alphaQuality: 92, effort: 6 }).toFile(target);
const output = await sharp(target).metadata();
console.log(JSON.stringify({ asset: `admin-${kind}.webp`, width: output.width, height: output.height, bytes: (await stat(target)).size, alpha: output.hasAlpha }));
