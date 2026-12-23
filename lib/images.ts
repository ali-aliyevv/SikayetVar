import { randomUUID } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { databaseFile } from "@lib/schema.mjs";

export const imagePath = (file: string) => path.join(/* turbopackIgnore: true */ path.dirname(databaseFile()), "uploads", path.basename(file));

const FORMATS = ["jpeg", "png", "webp", "heif", "avif", "gif"];

export type SavedImage = { file: string; width: number; height: number };

/** Şəkli yenidən kodlayır: ölçü kiçilir, çəkilən yer (GPS) və digər gizli məlumat silinir. Şəkil deyilsə xəta verir. */
export async function saveImage(upload: File): Promise<SavedImage> {
  const source = sharp(Buffer.from(await upload.arrayBuffer()), { limitInputPixels: 50_000_000 });
  if (!FORMATS.includes((await source.metadata()).format ?? "")) throw new Error("format");
  const file = `${randomUUID()}.webp`;
  await mkdir(path.dirname(imagePath(file)), { recursive: true });
  const { width, height } = await source.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(imagePath(file));
  return { file, width, height };
}

export const removeImages = (files: string[]) => Promise.all(files.map((f) => rm(imagePath(f), { force: true })));
