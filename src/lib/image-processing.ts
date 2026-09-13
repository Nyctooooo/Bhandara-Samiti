import sharp from "sharp";
export async function normalizeImage(
  bytes: Buffer,
  filename: string,
  mime: string,
) {
  if (!bytes.length || bytes.length > 5 * 1024 * 1024)
    throw new Error("Choose an image smaller than 5 MB.");
  const extensions: Record<string, string[]> = {
    jpeg: ["jpg", "jpeg"],
    png: ["png"],
    webp: ["webp"],
    avif: ["avif"],
  };
  const decoded = sharp(bytes, {
    limitInputPixels: 16_000_000,
    failOn: "warning",
  });
  const meta = await decoded.metadata();
  const format =
    meta.format === "heif" && meta.compression === "av1" ? "avif" : meta.format;
  if (
    !format ||
    !extensions[format]?.includes(
      filename.split(".").pop()?.toLowerCase() || "",
    ) ||
    mime !== `image/${format}` ||
    (meta.pages ?? 1) > 1 ||
    !meta.width ||
    !meta.height ||
    meta.width < 200 ||
    meta.height < 200
  )
    throw new Error(
      "Use a still JPEG, PNG, WebP or AVIF image, at least 200 × 200 pixels.",
    );
  // Decode/re-encode strips scripts, EXIF/GPS, filenames and original metadata.
  return decoded
    .rotate()
    .resize({
      width: 2560,
      height: 2560,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
}
