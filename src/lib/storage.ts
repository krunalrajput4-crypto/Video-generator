import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const STORAGE_ROOT = process.env.STORAGE_PATH || "./storage";

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function saveFile(
  category: "audio" | "video" | "uploads",
  extension: string,
  data: Buffer
): string {
  const dir = path.join(STORAGE_ROOT, category);
  ensureDir(dir);
  const filename = `${uuidv4()}.${extension}`;
  const filePath = path.join(dir, filename);
  fs.writeFileSync(filePath, data);
  return filePath;
}

export function getFilePath(category: string, filename: string): string {
  return path.join(STORAGE_ROOT, category, filename);
}

export function deleteFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

export function readFile(filePath: string): Buffer {
  return fs.readFileSync(filePath);
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function getPublicUrl(filePath: string): string {
  const relative = path.relative(STORAGE_ROOT, filePath);
  return `/api/files/${relative}`;
}
