import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

ffmpeg.setFfmpegPath(ffmpegPath.path);

const STORAGE_ROOT = process.env.STORAGE_PATH || "./storage";

export async function addWatermark(
  inputPath: string,
  text: string = "AI Generated Content"
): Promise<string> {
  const outputPath = path.join(
    STORAGE_ROOT,
    "video",
    `watermarked-${uuidv4()}.mp4`
  );
  ensureDir(path.dirname(outputPath));

  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilters(
        `drawtext=text='${text}':fontsize=20:fontcolor=white@0.7:x=w-tw-20:y=h-th-20:borderw=1:bordercolor=black@0.5`
      )
      .output(outputPath)
      .on("end", () => resolve(outputPath))
      .on("error", reject)
      .run();
  });
}

export async function convertAspectRatio(
  inputPath: string,
  ratio: "9:16" | "16:9" | "1:1"
): Promise<string> {
  const dimensions: Record<string, { w: number; h: number }> = {
    "9:16": { w: 1080, h: 1920 },
    "16:9": { w: 1920, h: 1080 },
    "1:1": { w: 1080, h: 1080 },
  };

  const { w, h } = dimensions[ratio];
  const outputPath = path.join(
    STORAGE_ROOT,
    "video",
    `${ratio.replace(":", "x")}-${uuidv4()}.mp4`
  );
  ensureDir(path.dirname(outputPath));

  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilters(`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`)
      .output(outputPath)
      .on("end", () => resolve(outputPath))
      .on("error", reject)
      .run();
  });
}

export async function processVideo(
  inputPath: string,
  aspectRatio: "9:16" | "16:9" | "1:1" = "16:9"
): Promise<string> {
  const watermarked = await addWatermark(inputPath);
  const final = await convertAspectRatio(watermarked, aspectRatio);
  // Clean up intermediate file
  if (fs.existsSync(watermarked) && watermarked !== final) {
    fs.unlinkSync(watermarked);
  }
  return final;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
