import sharp from "sharp";

export function gifStill(bytes: Buffer, width: number, height: number) {
  return sharp(bytes, { pages: 1 })
    .resize({ width, height, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
}
