import { randomBytes } from "node:crypto";
import { access, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { slugify } from "@/lib/slug";

import { eq, inArray } from "drizzle-orm";
import type { createDb } from "@/lib/db/client";
import { mediaFiles } from "@/lib/db/schema";

type Db = ReturnType<typeof createDb>["db"];

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
/** Solo nombres generados por saveImage: evita leer fuera de la carpeta */
export const FILE_PATTERN = /^[a-z0-9-]+\.webp$/;

// La carpeta viene de una variable de entorno: que el empaquetador no intente rastrear su contenido
const uploadsDir = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOADS_DIR || "public/assets/uploads");

/** Revisa las fotos nuevas en MySQL y las antiguas en el disco. */
export async function missingImages(files: string[]) {
  const valid = [...new Set(files.filter((file) => FILE_PATTERN.test(file)))];
  const { db } = await import("@/lib/db");
  const stored = new Set<string>();
  for (let i = 0; i < valid.length; i += 200) {
    const rows = await db.select({ file: mediaFiles.file }).from(mediaFiles).where(inArray(mediaFiles.file, valid.slice(i, i + 200)));
    for (const row of rows) stored.add(row.file);
  }
  const checks = await Promise.all(valid.filter((file) => !stored.has(file)).map(async (file) => {
    try {
      await access(path.join(uploadsDir(), file));
      return null;
    } catch {
      return file;
    }
  }));
  return [...files.filter((file) => !FILE_PATTERN.test(file)), ...checks.filter((file) => file !== null)];
}

export const mediaUrl = (file: string) => `/media/${file}`;

export class ImageError extends Error {}

/** Valida, corrige la orientación, reduce a 1600 px (o maxSide) y guarda en WebP. */
export async function saveImage(file: File, baseName: string, maxSide = MAX_SIDE) {
  if (!ACCEPTED.includes(file.type)) throw new ImageError(`"${file.name}" no es JPG, PNG ni WebP.`);
  if (file.size > MAX_BYTES) throw new ImageError(`"${file.name}" pesa más de 15 MB.`);

  const { data, info } = await sharp(Buffer.from(await file.arrayBuffer()))
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const slug = slugify(baseName, 60);
  const name = `${slug || "foto"}-${randomBytes(4).toString("hex")}.webp`;

  const { db } = await import("@/lib/db");
  await db.insert(mediaFiles).values({ file: name, data });
  return { file: name, width: info.width, height: info.height };
}

export async function readImage(file: string) {
  if (!FILE_PATTERN.test(file)) return null;
  const { db } = await import("@/lib/db");
  const [stored] = await db.select({ data: mediaFiles.data }).from(mediaFiles).where(eq(mediaFiles.file, file)).limit(1);
  if (stored) return stored.data;
  try {
    return await readFile(path.join(uploadsDir(), file));
  } catch {
    return null;
  }
}

export async function deleteStoredImage(file: string, db: Db) {
  if (!FILE_PATTERN.test(file)) return;
  await db.delete(mediaFiles).where(eq(mediaFiles.file, file));
  await unlink(path.join(uploadsDir(), file)).catch(() => {});
}

export async function deleteImage(file: string) {
  const { db } = await import("@/lib/db");
  await deleteStoredImage(file, db);
}
