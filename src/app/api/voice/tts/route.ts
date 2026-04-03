import { NextRequest, NextResponse } from "next/server";
import { speechToSpeech } from "@/lib/elevenlabs";
import { generateSpeechSarvam } from "@/lib/sarvam";
import { saveFile, getPublicUrl } from "@/lib/storage";
import prisma from "@/lib/db";

/**
 * TTS Pipeline: Sarvam (native Gujarati) → ElevenLabs STS (your cloned voice)
 * Result: proper Gujarati pronunciation in YOUR voice
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, voiceId, vibe, languageCode, speaker } = body;

    if (!text) {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400 }
      );
    }

    // Find the cloned voice
    let elevenLabsVoiceId = voiceId;
    if (!elevenLabsVoiceId) {
      const firstVoice = await prisma.voice.findFirst({
        where: { status: "active" },
        orderBy: { createdAt: "desc" },
      });
      if (firstVoice) {
        elevenLabsVoiceId = firstVoice.elevenLabsVoiceId;
      }
    }

    if (!elevenLabsVoiceId) {
      return NextResponse.json(
        { error: "No cloned voice found. Clone your voice first." },
        { status: 400 }
      );
    }

    // Step 1: Sarvam TTS → native Gujarati pronunciation
    const sarvamAudio = await generateSpeechSarvam(text, {
      languageCode: languageCode || "gu-IN",
      speaker: speaker || "priya",
      pace: 1.0,
      enablePreprocessing: true,
    });

    // Step 2: ElevenLabs Speech-to-Speech → convert to your cloned voice
    const vibeParams: Record<string, { stability: number; similarityBoost: number; style: number }> = {
      motivational: { stability: 0.45, similarityBoost: 0.85, style: 0.3 },
      educational: { stability: 0.55, similarityBoost: 0.9, style: 0.1 },
      calming: { stability: 0.65, similarityBoost: 0.9, style: 0.0 },
      energetic: { stability: 0.4, similarityBoost: 0.85, style: 0.4 },
      conversational: { stability: 0.5, similarityBoost: 0.9, style: 0.15 },
      inspirational: { stability: 0.48, similarityBoost: 0.87, style: 0.25 },
    };
    const params = vibe ? vibeParams[vibe] || {} : {};

    const finalAudio = await speechToSpeech({
      voiceId: elevenLabsVoiceId,
      audioBuffer: sarvamAudio,
      stability: params.stability ?? 0.5,
      similarityBoost: params.similarityBoost ?? 0.85,
      style: params.style ?? 0.2,
    });

    const audioPath = saveFile("audio", "mp3", finalAudio);
    const url = getPublicUrl(audioPath);

    return NextResponse.json({ url, path: audioPath });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "TTS failed" },
      { status: 500 }
    );
  }
}
