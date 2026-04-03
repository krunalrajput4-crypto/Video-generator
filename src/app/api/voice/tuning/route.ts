import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const TUNING_FILE = path.join(
  process.env.STORAGE_PATH || "./storage",
  "voice-tuning.json"
);

export interface VoiceTuningSettings {
  stability: number;
  similarityBoost: number;
  styleExaggeration: number;
  speakerBoost: boolean;
  sarvamSpeaker: string;
  sarvamPace: number;
}

const DEFAULTS: VoiceTuningSettings = {
  stability: 0.5,
  similarityBoost: 0.85,
  styleExaggeration: 0.0,
  speakerBoost: true,
  sarvamSpeaker: "priya",
  sarvamPace: 1.0,
};

function ensureDir(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export async function GET() {
  try {
    if (fs.existsSync(TUNING_FILE)) {
      const data = JSON.parse(fs.readFileSync(TUNING_FILE, "utf-8"));
      return NextResponse.json({ ...DEFAULTS, ...data });
    }
    return NextResponse.json(DEFAULTS);
  } catch {
    return NextResponse.json(DEFAULTS);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const settings: VoiceTuningSettings = {
      stability: body.stability ?? DEFAULTS.stability,
      similarityBoost: body.similarityBoost ?? DEFAULTS.similarityBoost,
      styleExaggeration: body.styleExaggeration ?? DEFAULTS.styleExaggeration,
      speakerBoost: body.speakerBoost ?? DEFAULTS.speakerBoost,
      sarvamSpeaker: body.sarvamSpeaker ?? DEFAULTS.sarvamSpeaker,
      sarvamPace: body.sarvamPace ?? DEFAULTS.sarvamPace,
    };
    ensureDir(TUNING_FILE);
    fs.writeFileSync(TUNING_FILE, JSON.stringify(settings, null, 2));
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Save failed" },
      { status: 500 }
    );
  }
}
