import { supabase } from "@/lib/supabase";

const MAX_INPUT_BYTES = 10 * 1024 * 1024;

interface ResizeOptions {
  width: number;
  height: number;
  /** "contain" keeps the whole picture on white (logos); the default crops to fill. */
  fit?: "cover" | "contain";
  /** Largest upload the bucket accepts. */
  maxBytes?: number;
}

function encodeCanvas(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

/** Resizes an image file in the browser and encodes it as WebP (or JPEG fallback). */
export async function resizeImage(file: File, options: ResizeOptions): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Please choose an image smaller than 10 MB.");
  }

  let source: ImageBitmap | HTMLImageElement;
  let cleanup: () => void;

  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    source = bitmap;
    cleanup = () => bitmap.close();
  } else {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not read this image. Try another file."));
    });
    source = img;
    cleanup = () => URL.revokeObjectURL(objectUrl);
  }

  try {
    const srcW = source instanceof ImageBitmap ? source.width : source.naturalWidth;
    const srcH = source instanceof ImageBitmap ? source.height : source.naturalHeight;
    if (!srcW || !srcH) throw new Error("Could not read image dimensions.");

    const { width, height } = options;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare image encoder.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const pick = options.fit === "contain" ? Math.min : Math.max;
    const scale = pick(width / srcW, height / srcH);
    const w = srcW * scale;
    const h = srcH * scale;
    if (options.fit === "contain") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(source, (width - w) / 2, (height - h) / 2, w, h);

    const maxBytes = options.maxBytes ?? 512 * 1024;
    let type = "image/webp";
    let blob = await encodeCanvas(canvas, type, 0.82);
    if (!blob || blob.type !== type) {
      // Safari and iOS cannot encode WebP via canvas; fill transparent pixels with white before encoding JPEG.
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      type = "image/jpeg";
      blob = await encodeCanvas(canvas, type, 0.82);
    }
    if (blob && blob.size > maxBytes) blob = await encodeCanvas(canvas, type, 0.65);
    if (!blob || blob.type !== type) {
      throw new Error("Your browser could not encode this photo. Try a different browser.");
    }
    if (blob.size > maxBytes) {
      throw new Error("Photo is still too large after resizing. Try a simpler image.");
    }
    return blob;
  } finally {
    cleanup();
  }
}

/** Resizes and uploads, returning a public URL that changes on every upload. */
export async function uploadImage(bucket: string, path: string, file: File, options: ResizeOptions): Promise<string> {
  const blob = await resizeImage(file, options);
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type,
    upsert: true,
    cacheControl: "3600",
  });
  if (error) throw new Error("Could not upload the picture. Please try again.");

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export const avatarPath = (userId: string) => `${userId}/avatar`;

/** Crops to a 400×400 square and uploads to the fixed per-member path. */
export function uploadAvatar(userId: string, file: File): Promise<string> {
  return uploadImage("avatars", avatarPath(userId), file, { width: 400, height: 400 });
}

/** Removes the caller's uploaded avatar file if it exists. */
export async function removeAvatar(userId: string): Promise<void> {
  const { error } = await supabase.storage.from("avatars").remove([avatarPath(userId)]);
  if (error) throw new Error("Could not remove your photo. Please try again.");
}
