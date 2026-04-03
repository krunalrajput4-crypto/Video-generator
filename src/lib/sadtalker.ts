/**
 * SadTalker via Replicate API
 * Free talking head video generation: single photo + audio = video
 * No GPU needed — runs on Replicate's cloud
 */

import Replicate from "replicate";
import { env } from "./env";

const MODEL_VERSION =
  "3aa3dac9353cc4d6bd62a8f95957bd844003b401ca4e4a9b33baa574c549d376";

function getReplicate() {
  return new Replicate({ auth: env.REPLICATE_API_TOKEN });
}

/**
 * Generate a talking head video from a photo and audio file.
 * Returns the URL of the generated video.
 */
export async function generateTalkingVideo(params: {
  imageUrl: string; // Public URL to a face photo
  audioUrl: string; // Public URL to audio file
  enhancer?: "gfpgan" | "RestoreFormer";
  preprocess?: "crop" | "resize" | "full";
}): Promise<string> {
  const replicate = getReplicate();

  const output = await replicate.run(
    `cjwbw/sadtalker:${MODEL_VERSION}`,
    {
      input: {
        source_image: params.imageUrl,
        driven_audio: params.audioUrl,
        enhancer: params.enhancer || "gfpgan",
        preprocess: params.preprocess || "full",
      },
    }
  );

  // Output is a URL string
  if (typeof output === "string") return output;
  if (output && typeof output === "object" && "url" in output) {
    return (output as { url: string }).url;
  }

  throw new Error("SadTalker returned unexpected output: " + JSON.stringify(output));
}

/**
 * Start a prediction (non-blocking) and return the prediction ID
 */
export async function startTalkingVideo(params: {
  imageUrl: string;
  audioUrl: string;
  enhancer?: "gfpgan" | "RestoreFormer";
  preprocess?: "crop" | "resize" | "full";
}): Promise<string> {
  const replicate = getReplicate();

  const prediction = await replicate.predictions.create({
    version: MODEL_VERSION,
    input: {
      source_image: params.imageUrl,
      driven_audio: params.audioUrl,
      enhancer: params.enhancer || "gfpgan",
      preprocess: params.preprocess || "full",
    },
  });

  return prediction.id;
}

/**
 * Check prediction status
 */
export async function getPredictionStatus(
  predictionId: string
): Promise<{
  status: string;
  videoUrl?: string;
  error?: string;
}> {
  const replicate = getReplicate();
  const prediction = await replicate.predictions.get(predictionId);

  return {
    status: prediction.status, // "starting" | "processing" | "succeeded" | "failed"
    videoUrl:
      prediction.status === "succeeded"
        ? typeof prediction.output === "string"
          ? prediction.output
          : undefined
        : undefined,
    error:
      prediction.status === "failed"
        ? String(prediction.error || "Unknown error")
        : undefined,
  };
}

/**
 * Download video from URL
 */
export async function downloadVideo(videoUrl: string): Promise<Buffer> {
  const response = await fetch(videoUrl);
  if (!response.ok) throw new Error("Failed to download video");
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
