export interface CompressedImageResult {
  file: File;
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
}

/**
 * Compresses a crop leaf photo on-device before upload to reduce rural bandwidth usage.
 * Resizes longest dimension to <= 1024px and encodes JPEG at 0.82 quality.
 */
export async function compressLeafImage(
  inputFile: File,
  maxDimension = 1024,
  quality = 0.82
): Promise<CompressedImageResult> {
  const originalBytes = inputFile.size;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(inputFile);
  });

  if (typeof HTMLCanvasElement === "undefined") {
    return { file: inputFile, dataUrl, originalBytes, compressedBytes: originalBytes };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image data"));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { file: inputFile, dataUrl, originalBytes, compressedBytes: originalBytes };
  }

  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality)
  );

  if (!blob) {
    return { file: inputFile, dataUrl, originalBytes, compressedBytes: originalBytes };
  }

  const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
  const safeName = inputFile.name.replace(/\.[^.]+$/, "") + ".jpg";
  const compressedFile = new File([blob], safeName, { type: "image/jpeg" });

  return {
    file: compressedFile,
    dataUrl: compressedDataUrl,
    originalBytes,
    compressedBytes: compressedFile.size,
  };
}
