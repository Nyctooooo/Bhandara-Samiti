import { it, expect } from "vitest";
import sharp from "sharp";
import { normalizeImage } from "../src/lib/image-processing";
it("re-encodes real photos and strips original metadata", async () => {
  const input = await sharp({
    create: { width: 240, height: 240, channels: 3, background: "#2446eb" },
  })
    .jpeg()
    .withMetadata()
    .toBuffer();
  const result = await normalizeImage(input, "photo.jpg", "image/jpeg");
  const meta = await sharp(result).metadata();
  expect(meta.format).toBe("webp");
  expect(meta.exif).toBeUndefined();
});
it("rejects disguised HTML, SVG and mismatched extension", async () => {
  await expect(
    normalizeImage(
      Buffer.from("<html><script>alert(1)</script></html>"),
      "photo.jpg",
      "image/jpeg",
    ),
  ).rejects.toThrow();
  await expect(
    normalizeImage(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"/>',
      ),
      "image.svg",
      "image/svg+xml",
    ),
  ).rejects.toThrow();
  const png = await sharp({
    create: { width: 240, height: 240, channels: 3, background: "#2446eb" },
  })
    .png()
    .toBuffer();
  await expect(
    normalizeImage(png, "photo.jpg", "image/jpeg"),
  ).rejects.toThrow();
});
it("rejects oversized input", async () => {
  await expect(
    normalizeImage(
      Buffer.alloc(5 * 1024 * 1024 + 1),
      "photo.jpg",
      "image/jpeg",
    ),
  ).rejects.toThrow();
});
for (const format of ["png", "webp", "avif"] as const) {
  it(`accepts a real ${format} and normalizes it`, async () => {
    const input = await sharp({
      create: { width: 240, height: 240, channels: 3, background: "#2446eb" },
    })
      .toFormat(format)
      .toBuffer();
    const result = await normalizeImage(
      input,
      `photo.${format}`,
      `image/${format}`,
    );
    expect((await sharp(result).metadata()).format).toBe("webp");
  });
}
it("rejects a compressed image with excessive decoded dimensions", async () => {
  const input = await sharp({
    create: { width: 4100, height: 4100, channels: 3, background: "#2446eb" },
  })
    .png()
    .toBuffer();
  expect(input.length).toBeLessThan(5 * 1024 * 1024);
  await expect(
    normalizeImage(input, "large.png", "image/png"),
  ).rejects.toThrow();
});
it("rejects executable and JavaScript bytes renamed as photos", async () => {
  for (const input of [
    Buffer.from("MZ executable test"),
    Buffer.from("alert('harmless audit')"),
  ])
    await expect(
      normalizeImage(input, "fake.jpg", "image/jpeg"),
    ).rejects.toThrow();
});
