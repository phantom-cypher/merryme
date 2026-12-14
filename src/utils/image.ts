const ALLOWED_INPUT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB raw input cap

export interface ProcessedPhotoResult {
  dataUrl: string;
  width: number;
  height: number;
  byteLength: number;
}

/**
 * Safely decodes and compresses a user-selected image entirely in the browser.
 * Outputs a JPEG/WebP data URL sized for fast card rendering and shareable links.
 */
export async function processUploadedPhoto(file: File): Promise<ProcessedPhotoResult> {
  if (!ALLOWED_INPUT_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPG, or WebP image file.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is larger than 12 MB. Please choose a smaller photo.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Iteratively fit within 120 KB so the photo can even travel inside a share URL
    let quality = 0.82;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 120_000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 155_000) {
      // Scale down further if still dense
      const smallerCanvas = document.createElement('canvas');
      smallerCanvas.width = Math.round(width * 0.72);
      smallerCanvas.height = Math.round(height * 0.72);
      const sCtx = smallerCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
        dataUrl = smallerCanvas.toDataURL('image/jpeg', 0.72);
      }
    }

    return {
      dataUrl,
      width,
      height,
      byteLength: dataUrl.length,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}
