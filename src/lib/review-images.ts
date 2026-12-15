// Review photo limits, shared by the review form and /api/reviews.
// The Clerk proxy buffers request bodies up to 10 MB (Next 16 default), so
// photos are resized in the browser and 4 × 2 MB stays well under that.

export const MAX_REVIEW_IMAGES = 4;
export const MAX_REVIEW_IMAGE_BYTES = 2 * 1024 * 1024;
export const REVIEW_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.82;

export class ReviewImageError extends Error {}

/**
 * Browser only. Shrinks a photo to at most 1600px on its longest side and
 * re-encodes it as JPEG (keeps EXIF rotation, drops other metadata such as GPS).
 * Throws ReviewImageError when the browser can't read the file
 * (e.g. HEIC outside Safari) or the result is still too large.
 */
export async function prepareReviewImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new ReviewImageError(`"${file.name}" is not an image.`);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ReviewImageError(
      `Couldn't read "${file.name}". Please use a JPG, PNG or WebP photo.`,
    );
  }

  try {
    const scale = Math.min(
      1,
      MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx)
      throw new ReviewImageError("Your browser couldn't process this photo.");

    // JPEG has no transparency: paint white behind transparent PNGs.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob)
      throw new ReviewImageError("Your browser couldn't process this photo.");
    if (blob.size > MAX_REVIEW_IMAGE_BYTES) {
      throw new ReviewImageError(
        `"${file.name}" is too large, even after resizing.`,
      );
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
