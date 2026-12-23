import sharp from "sharp";
import { run } from "@lib/db";

const FORMATS = ["jpeg", "png", "webp", "heif", "avif", "gif"];

export type ReadyImage = { data: Uint8Array; width: number; height: number };

/** Şəkli yenidən kodlayır: ölçü kiçilir, çəkilən yer (GPS) və digər gizli məlumat silinir. Şəkil deyilsə xəta verir. */
export async function prepareImage(upload: File): Promise<ReadyImage> {
  const source = sharp(Buffer.from(await upload.arrayBuffer()), { limitInputPixels: 50_000_000 });
  if (!FORMATS.includes((await source.metadata()).format ?? "")) throw new Error("format");
  const { data, info } = await source.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

/** Şəkil bazada saxlanır, şikayət silinəndə o da silinir. */
export async function saveImage(complaintId: number, { data, width, height }: ReadyImage) {
  const { id } = await run("INSERT INTO images (complaint_id, file, width, height) VALUES (?, '', ?, ?)", complaintId, width, height);
  await run("INSERT INTO image_data (image_id, data) VALUES (?, ?)", id, data);
}
