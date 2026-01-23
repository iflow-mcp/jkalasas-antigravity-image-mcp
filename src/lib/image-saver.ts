import * as fs from "fs";
import * as path from "path";
import type { ProviderImage } from "../core/provider-types.js";

export interface GeneratedImage {
  path: string;
  mimeType: string;
  index: number;
}

function slugify(text: string, maxLength: number = 30): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength);
}

function getExtension(mimeType: string): string {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
  };
  return extensions[mimeType] ?? "png";
}

function getMimeTypeFromUrl(url: string): string {
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
  };
  return mimeTypes[ext] ?? "image/png";
}

export function getOutputDir(customPath?: string): string {
  if (customPath) {
    const absolutePath = path.isAbsolute(customPath)
      ? customPath
      : path.resolve(process.cwd(), customPath);

    if (!fs.existsSync(absolutePath)) {
      fs.mkdirSync(absolutePath, { recursive: true });
    }

    return absolutePath;
  }

  return process.cwd();
}

export function generateFilename(
  prompt: string,
  index: number,
  mimeType: string,
  customName?: string
): string {
  const defaultExt = getExtension(mimeType);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const suffix = index > 0 ? `-${index + 1}` : "";

  if (customName) {
    const extensionMatch = customName.match(/\.([a-zA-Z0-9]+)$/);
    if (extensionMatch) {
      const userExtension = (extensionMatch[1] ?? "").toLowerCase();
      const baseName = customName.slice(0, customName.lastIndexOf("."));
      return `${slugify(baseName, 50)}${suffix}.${userExtension}`;
    }
    return `${slugify(customName, 50)}${suffix}.${defaultExt}`;
  }

  const slug = slugify(prompt);
  return `${slug}-${timestamp}${suffix}.${defaultExt}`;
}

export function saveBase64Image(
  base64Data: string,
  filename: string,
  outputDir: string
): string {
  const buffer = Buffer.from(base64Data, "base64");
  const filePath = path.join(outputDir, filename);
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

export async function downloadImage(url: string): Promise<{ data: string; mimeType: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
  }

  const contentType = response.headers.get("content-type") || getMimeTypeFromUrl(url);
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64 = buffer.toString("base64");

  return {
    data: base64,
    mimeType: contentType,
  };
}

export async function saveProviderImage(
  image: ProviderImage,
  prompt: string,
  index: number,
  outputDir: string,
  customName?: string
): Promise<GeneratedImage> {
  let data: string;
  let mimeType: string;

  if (image.kind === "base64") {
    data = image.data;
    mimeType = image.mimeType;
  } else {
    const downloaded = await downloadImage(image.url);
    data = downloaded.data;
    mimeType = image.mimeType || downloaded.mimeType;
  }

  const filename = generateFilename(prompt, index, mimeType, customName);
  const filePath = saveBase64Image(data, filename, outputDir);

  return {
    path: filePath,
    mimeType,
    index,
  };
}

export async function saveProviderImages(
  images: ProviderImage[],
  prompt: string,
  outputDir: string,
  customName?: string
): Promise<GeneratedImage[]> {
  const savedImages: GeneratedImage[] = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    if (!image) continue;

    const savedImage = await saveProviderImage(image, prompt, i, outputDir, customName);
    savedImages.push(savedImage);
  }

  return savedImages;
}

export function formatImageOutput(images: GeneratedImage[]): string {
  if (images.length === 0) {
    return "No images were generated.";
  }

  const lines: string[] = [];
  lines.push(`## Generated ${images.length} Image${images.length > 1 ? "s" : ""}\n`);

  for (const image of images) {
    lines.push(`![Generated Image](${image.path})\n`);
    lines.push(`**Saved to:** \`${image.path}\`\n`);
  }

  if (images.length === 1 && images[0]) {
    lines.push(`\nTo view: \`open "${images[0].path}"\``);
  }

  return lines.join("\n");
}
