import { NextRequest, NextResponse } from "next/server";
import { speechToSpeech } from "@/lib/elevenlabs";
import { generateSpeechSarvam } from "@/lib/sarvam";
import { saveFile, getPublicUrl } from "@/lib/storage";
import fs from "fs";
import path from "path";

const TUNING_FILE = path.join(
  process.env.STORAGE_PATH || "./storage",
  "voice-tuning.json"
);

function loadTuning() {
  try {
    if (fs.existsSync(TUNING_FILE)) {
      return JSON.parse(fs.readFileSync(TUNING_FILE, "utf-8"));
    }
  } catch {}
  return {};
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, voiceId } = body;

    if (!text || !voiceId) {
      return NextResponse.json(
        { error: "text and voiceId are required" },
        { status: 400 }
      );
    }

    // Load saved tuning or use request overrides
    const tuning = loadTuning();
    const stability = body.stability ?? tuning.stability ?? 0.5;
    const similarityBoost = body.similarityBoost ?? tuning.similarityBoost ?? 0.85;
    const style = body.style ?? tuning.styleExaggeration ?? 0.0;
    const speaker = body.speaker ?? tuning.sarvamSpeaker ?? "priya";
    const pace = body.pace ?? tuning.sarvamPace ?? 1.0;

    // Step 1: Sarvam for native Gujarati pronunciation
    const sarvamAudio = await generateSpeechSarvam(text, {
      languageCode: body.languageCode || "gu-IN",
      speaker,
      pace,
    });

    // Step 2: ElevenLabs STS to convert to cloned voice
    const finalAudio = await speechToSpeech({
      voiceId,
      audioBuffer: sarvamAudio,
      stability,
      similarityBoost,
      style,
    });

    const audioPath = saveFile("audio", "mp3", finalAudio);
    const url = getPublicUrl(audioPath);

    return NextResponse.json({ url, path: audioPath });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Voice test failed" },
      { status: 500 }
    );
  }
}
