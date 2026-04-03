import prisma from "./db";
import { speechToSpeech } from "./elevenlabs";
import { generateSpeechSarvam } from "./sarvam";
import { startTalkingVideo, getPredictionStatus, downloadVideo } from "./sadtalker";
import { uploadAsset } from "./heygen";
import { processVideo } from "./ffmpeg";
import { saveFile, getPublicUrl } from "./storage";
import fs from "fs";
import path from "path";

function loadTuning() {
  try {
    const file = path.join(process.env.STORAGE_PATH || "./storage", "voice-tuning.json");
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {}
  return {};
}

// Vibe-based voice tuning for ElevenLabs STS
const VIBE_PARAMS: Record<string, { stability: number; similarityBoost: number; style: number }> = {
  motivational: { stability: 0.45, similarityBoost: 0.92, style: 0.15 },
  educational: { stability: 0.55, similarityBoost: 0.95, style: 0.0 },
  social_awareness: { stability: 0.5, similarityBoost: 0.92, style: 0.1 },
  calming: { stability: 0.65, similarityBoost: 0.95, style: 0.0 },
  energetic: { stability: 0.4, similarityBoost: 0.92, style: 0.2 },
  conversational: { stability: 0.5, similarityBoost: 0.95, style: 0.1 },
  inspirational: { stability: 0.48, similarityBoost: 0.92, style: 0.15 },
  storytelling: { stability: 0.52, similarityBoost: 0.95, style: 0.1 },
};

export async function startVideoGeneration(params: {
  videoId: string;
  scriptContent: string;
  voiceElevenLabsId: string;
  avatarImageUrl: string; // Public URL to avatar photo
  vibe: string;
  background?: string;
  aspectRatio?: string;
}) {
  try {
    // Step 1: Sarvam TTS → native Gujarati pronunciation
    await prisma.video.update({
      where: { id: params.videoId },
      data: { status: "generating_audio" },
    });

    const tuning = loadTuning();

    const sarvamAudio = await generateSpeechSarvam(params.scriptContent, {
      languageCode: "gu-IN",
      speaker: tuning.sarvamSpeaker || "priya",
      pace: tuning.sarvamPace || 1.0,
      enablePreprocessing: true,
    });

    // Step 2: ElevenLabs STS → convert to cloned voice
    const vibeParams = VIBE_PARAMS[params.vibe] || VIBE_PARAMS.conversational;

    const finalAudio = await speechToSpeech({
      voiceId: params.voiceElevenLabsId,
      audioBuffer: sarvamAudio,
      stability: tuning.stability ?? vibeParams.stability,
      similarityBoost: tuning.similarityBoost ?? vibeParams.similarityBoost,
      style: tuning.styleExaggeration ?? vibeParams.style,
    });

    const audioPath = saveFile("audio", "mp3", finalAudio);

    await prisma.video.update({
      where: { id: params.videoId },
      data: { audioPath, status: "generating_video" },
    });

    // Step 3: Upload audio to HeyGen's CDN (free, just for hosting) to get a public URL
    const audioBuffer = fs.readFileSync(audioPath);
    const audioUrl = await uploadAsset(
      Buffer.from(audioBuffer),
      "voice-audio.mp3",
      "audio/mpeg"
    );

    // Step 4: SadTalker via Replicate — generate talking head video
    const predictionId = await startTalkingVideo({
      imageUrl: params.avatarImageUrl,
      audioUrl,
      enhancer: "gfpgan",
      preprocess: "full",
    });

    await prisma.video.update({
      where: { id: params.videoId },
      data: { heygenVideoId: predictionId, status: "processing" },
    });
  } catch (error) {
    await prisma.video.update({
      where: { id: params.videoId },
      data: {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      },
    });
  }
}

export async function checkAndFinalizeVideo(videoId: string) {
  const video = await prisma.video.findUnique({ where: { id: videoId } });
  if (!video || !video.heygenVideoId) return video;

  if (video.status === "processing") {
    const status = await getPredictionStatus(video.heygenVideoId);

    if (status.status === "succeeded" && status.videoUrl) {
      await prisma.video.update({
        where: { id: videoId },
        data: { status: "watermarking" },
      });

      const rawVideo = await downloadVideo(status.videoUrl);
      const rawPath = saveFile("video", "mp4", rawVideo);

      const finalPath = await processVideo(
        rawPath,
        (video.aspectRatio as "9:16" | "16:9" | "1:1") || "16:9"
      );

      await prisma.video.update({
        where: { id: videoId },
        data: {
          videoPath: finalPath,
          videoUrl: status.videoUrl,
          status: "ready",
        },
      });
    } else if (status.status === "failed") {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          status: "failed",
          errorMessage: status.error || "Video generation failed",
        },
      });
    }
    // "starting" or "processing" — still in progress, no update needed
  }

  return prisma.video.findUnique({ where: { id: videoId } });
}
